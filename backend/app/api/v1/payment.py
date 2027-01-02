import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import client_info, get_current_user
from app.core.envelope import success
from app.core.errors import AppError, ErrorCode, NotFoundError
from app.core.rate_limit import limit_payment, limit_payment_confirm
from app.core.security import now_utc
from app.db.database import get_db
from app.models.payment import PaymentTransaction
from app.models.user import User
from app.schemas.payment import ConfirmPaymentReq, CreatePaymentReq, PaymentCreateOut, PaymentStatusOut, PlanOut
from app.services.entitlements import extend_until
from app.services.vnpay_service import get_vnpay_url, verify_vnpay_ipn
from app.services import organizations
from app.core.config import settings


router = APIRouter(prefix="/payment", tags=["payment"])




from app.models.organization import Organization, OrgSubscription
from app.services.plans import get_plans


@router.get("/plans")
def list_plans():
    return success([PlanOut(id=p.id, kind=p.kind, label=p.label, amount=p.amount, days=p.days,
                            seat_limit=p.seat_limit, self_serve=p.self_serve)
                    for p in get_plans().values()])


@router.post("/create", dependencies=[Depends(limit_payment)])
def create_payment_url(body: CreatePaymentReq, request: Request,
                       db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    plan = get_plans().get(body.plan_id)
    if plan is None:
        raise AppError(422, ErrorCode.VALIDATION_ERROR, "Invalid plan",
                       [{"field": "planId", "message": "Unknown plan"}])
    if not plan.self_serve:
        raise AppError(403, ErrorCode.FORBIDDEN,
                       "This plan is sold via a service proposal. Please contact sales.")

    org_id = None
    if plan.kind == "organization":
        if body.organization_id is None:
            raise AppError(422, ErrorCode.VALIDATION_ERROR, "organizationId is required",
                           [{"field": "organizationId", "message": "Required for organization plans"}])
        org = db.get(Organization, body.organization_id)
        if org is None or org.owner_user_id != current_user.id:
            raise NotFoundError("Organization not found")
        if plan.id == "b2b_pilot" and db.scalar(select(OrgSubscription.id).where(
                OrgSubscription.organization_id == org.id, OrgSubscription.plan_id == "b2b_pilot")):
            raise AppError(409, ErrorCode.CONFLICT, "The pilot plan can only be purchased once")
        org_id = org.id
    elif body.organization_id is not None:
        raise AppError(422, ErrorCode.VALIDATION_ERROR, "organizationId is not allowed for this plan")

    _, ip = client_info(request)
    order_id = f"ORD{uuid.uuid4().hex[:20]}"
    db.add(PaymentTransaction(user_id=current_user.id, order_id=order_id, plan_id=plan.id,
                              amount=plan.amount, grant_days=plan.days, status="pending",
                              organization_id=org_id))
    db.commit()
    url = get_vnpay_url(order_id, plan.amount, ip or "127.0.0.1",
                        f"Payment for {plan.id} order {order_id}")
    return success(PaymentCreateOut(payment_url=url, order_id=order_id,
                                    expires_at=now_utc() + timedelta(minutes=15)))


@router.get("/status/{order_id}")
def payment_status(
    order_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    txn = db.scalar(select(PaymentTransaction).where(
        PaymentTransaction.order_id == order_id,
        PaymentTransaction.user_id == current_user.id,
    ))
    if txn is None:
        raise NotFoundError("Order not found")
    return success(PaymentStatusOut(
        order_id=txn.order_id, status=txn.status, plan_id=txn.plan_id, amount=txn.amount,
        paid_at=txn.paid_at, paid_pro_until=current_user.paid_pro_until,
    ))


def _apply_vnpay_result(db: Session, params: dict) -> tuple[str, str, PaymentTransaction | None]:
    """Xử lý kết quả VNPay đã ký, dùng chung cho IPN và trang trả về. Trả (RspCode, Message, txn)."""
    if not verify_vnpay_ipn(params.copy()):
        return "97", "Invalid Signature", None
    try:
        amount = int(params.get("vnp_Amount", "")) // 100
    except ValueError:
        return "99", "Invalid request", None

    txn = db.scalar(
        select(PaymentTransaction)
        .where(PaymentTransaction.order_id == params.get("vnp_TxnRef"))
        .with_for_update()
    )
    if not txn:
        return "01", "Order Not Found", None
    if txn.amount != amount:
        return "04", "Invalid Amount", txn

    ok = params.get("vnp_ResponseCode") == "00" and params.get("vnp_TransactionStatus") == "00"
    # Đơn từng thất bại vẫn được kích hoạt nếu sau đó VNPay báo đã thu tiền.
    if txn.status == "success" or (txn.status == "failed" and not ok):
        return "02", "Order already confirmed", txn

    txn.vnp_transaction_no = params.get("vnp_TransactionNo")
    txn.vnp_response_code = params.get("vnp_ResponseCode")
    if ok:
        txn.status, txn.paid_at = "success", now_utc()
        plan = get_plans().get(txn.plan_id)
        if plan is not None and plan.kind == "organization" and txn.organization_id:
            organizations.activate_subscription(
                db, txn.organization_id, plan_id=plan.id, days=txn.grant_days,
                seat_limit=plan.seat_limit or settings.B2B_PILOT_SEATS,
                amount=txn.amount, order_id=txn.order_id)
        else:
            user = db.scalar(select(User).where(User.id == txn.user_id).with_for_update())
            if user is not None:                       # tránh lỗi khi user đã bị xóa
                user.paid_pro_until = extend_until(user.paid_pro_until, txn.grant_days)
    else:
        txn.status = "failed"
    db.commit()
    return "00", "Confirm Success", txn


@router.get("/ipn")
def vnpay_ipn(request: Request, db: Session = Depends(get_db)):
    code, message, _ = _apply_vnpay_result(db, dict(request.query_params))
    return {"RspCode": code, "Message": message}


@router.post("/confirm", dependencies=[Depends(limit_payment_confirm)])
def confirm_payment(body: ConfirmPaymentReq, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_user)):
    """FE gửi lại nguyên tham số VNPay trên URL trả về, phòng khi IPN chậm hoặc không tới được."""
    params = dict(body.params)
    if not verify_vnpay_ipn(params.copy()):
        raise AppError(422, ErrorCode.VALIDATION_ERROR, "Invalid payment signature")
    # Chỉ chủ đơn hàng được xác nhận.
    owned = db.scalar(select(PaymentTransaction.id).where(
        PaymentTransaction.order_id == params.get("vnp_TxnRef"),
        PaymentTransaction.user_id == current_user.id))
    if owned is None:
        raise NotFoundError("Order not found")
    code, message, txn = _apply_vnpay_result(db, params)
    if code not in ("00", "02"):
        raise AppError(422, ErrorCode.VALIDATION_ERROR, message)
    db.refresh(txn)
    db.refresh(current_user)
    return success(PaymentStatusOut(
        order_id=txn.order_id, status=txn.status, plan_id=txn.plan_id, amount=txn.amount,
        paid_at=txn.paid_at, paid_pro_until=current_user.paid_pro_until,
    ))
