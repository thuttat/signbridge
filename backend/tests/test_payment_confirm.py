from urllib.parse import parse_qsl

import pytest
from sqlalchemy import select

from app.models.organization import OrgSubscription
from app.services import vnpay_service


def _result(order_id: str, amount: int, code: str = "00") -> dict:
    params = {"vnp_TxnRef": order_id, "vnp_Amount": str(amount * 100),
              "vnp_ResponseCode": code, "vnp_TransactionStatus": code, "vnp_TransactionNo": "1"}
    params["vnp_SecureHash"] = vnpay_service._sign(vnpay_service._build_query(params))
    return params


@pytest.fixture(autouse=True)
def _secret(monkeypatch):
    monkeypatch.setattr(vnpay_service.settings, "VNPAY_HASH_SECRET", "test-secret")


def _pilot_order(client, headers):
    org_id = client.post("/api/v1/organizations", json={"name": "CLB"}, headers=headers).json()["data"]["id"]
    r = client.post("/api/v1/payment/create", json={"planId": "b2b_pilot", "organizationId": org_id}, headers=headers)
    return org_id, r.json()["data"]["orderId"]


def _confirm(client, headers, params):
    return client.post("/api/v1/payment/confirm", json={"params": params}, headers=headers)


def test_signed_return_activates_organization_once(client, db, make_user):
    _, h = make_user()
    org_id, order = _pilot_order(client, h)
    params = _result(order, 1_490_000)

    assert _confirm(client, h, params).json()["data"]["status"] == "success"
    assert _confirm(client, h, params).json()["data"]["status"] == "success"
    ipn = client.get("/api/v1/payment/ipn", params=params).json()
    assert ipn["RspCode"] == "02"

    subs = db.scalars(select(OrgSubscription).where(OrgSubscription.plan_id == "b2b_pilot")).all()
    assert [str(s.organization_id) for s in subs].count(org_id) == 1
    assert client.get("/api/v1/organizations/me", headers=h).json()["data"]["planId"] == "b2b_pilot"


def test_cancelled_payment_is_marked_failed(client, make_user):
    _, h = make_user()
    _, order = _pilot_order(client, h)

    assert _confirm(client, h, _result(order, 1_490_000, "24")).json()["data"]["status"] == "failed"
    assert client.get("/api/v1/organizations/me", headers=h).json()["data"]["planId"] is None


def test_confirm_rejects_forged_and_foreign_requests(client, make_user):
    _, h = make_user()
    _, other = make_user()
    _, order = _pilot_order(client, h)

    forged = _result(order, 1_490_000, "24") | {"vnp_ResponseCode": "00", "vnp_TransactionStatus": "00"}
    assert _confirm(client, h, forged).status_code == 422
    assert _confirm(client, other, _result(order, 1_490_000)).status_code == 404
    assert _confirm(client, h, _result(order, 1_000)).status_code == 422
    assert client.get(f"/api/v1/payment/status/{order}", headers=h).json()["data"]["status"] == "pending"
