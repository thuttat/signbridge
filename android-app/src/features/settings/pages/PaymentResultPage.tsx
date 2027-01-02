import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AppScreen } from '../../../components/layout/AppScreen'
import { confirmPayment, getPaymentStatus, type PaymentStatus } from '../subscriptions.api'

export function PaymentResultPage() {
  const [params] = useSearchParams()
  const orderId = params.get('vnp_TxnRef') || ''
  const [status, setStatus] = useState<PaymentStatus | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  // BE không ghi trạng thái "failed" khi người dùng hủy, nên đọc mã VNPay trả về chỉ để báo cho đúng.
  const responseCode = params.get('vnp_ResponseCode')
  const cancelled = !!responseCode && responseCode !== '00' && status?.status !== 'success'
  const waiting = status?.status === 'pending' && !cancelled
  // IPN thường đến chậm vài giây: tự kiểm tra lại tối đa 5 lần.
  useEffect(() => {
    if (!waiting || attempt >= 5) return
    const timer = window.setTimeout(() => setAttempt(x => x + 1), 3000)
    return () => window.clearTimeout(timer)
  }, [waiting, attempt])
  useEffect(() => {
    if (!orderId) return
    const controller = new AbortController()
    // A success query parameter is never sufficient: the BE verifies the VNPay
    // signature (confirm) and only the BE's answer is shown here.
    const read = () => getPaymentStatus(orderId, controller.signal)
    const load = params.has('vnp_SecureHash')
      ? confirmPayment(orderId, Object.fromEntries(params), controller.signal).catch(read)
      : read()
    void load.then(row => {
      if (!controller.signal.aborted) setStatus(row)
    }).catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Chưa kiểm tra được giao dịch.') })
    return () => controller.abort()
  }, [orderId, attempt, params])
  return <AppScreen activeNavigation="profile"><div className="plans-page"><h1>Kết quả thanh toán</h1>
    {!orderId ? <p role="alert">Thiếu mã đơn hàng.</p> : error ? <p role="alert">{error}</p> :
      <p role="status">{status?.status === 'success' ? 'Máy chủ đã xác nhận thanh toán thành công.' : status?.status === 'failed' || cancelled ? 'Giao dịch không thành công hoặc đã bị hủy.' : 'Đang chờ xác nhận từ máy chủ thanh toán.'}</p>}
    {!!orderId && status?.status !== 'success' && <button className="catalog-button" onClick={() => { setError(''); setAttempt(x => x + 1) }}>Kiểm tra lại giao dịch</button>}
    {status?.status === 'success' && status.paidProUntil && <p>Quyền trả phí đến {new Date(status.paidProUntil).toLocaleString('vi-VN')}.</p>}
    {status?.status === 'success' && status.planId.startsWith('b2b') && <p><Link to="/company">Mở cổng quản trị trung tâm</Link></p>}
    <Link to={status?.planId.startsWith('b2b') ? '/plans?type=business' : '/plans'}>Xem gói và quyền sử dụng</Link>
  </div></AppScreen>
}
