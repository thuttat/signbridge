import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/b2b-ui/Button'
import { Card, StatusBanner } from '../../components/b2b-ui/Surface'
import { getStoredSession, logout } from '../auth/auth.service'
import { errorText } from '../classroom/classroom.api'
import { useApp } from '../classroom/classroom.app-context'
import { homeFor } from '../classroom/classroom.navigation'
import './invitation.css'

export function AcceptInvitationPage() {
  const [params] = useSearchParams()
  const token = params.get('token')?.trim() ?? ''
  const { api, report } = useApp()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const email = getStoredSession()?.user.email

  async function accept() {
    setBusy(true)
    setError('')
    try {
      const result = await api.acceptInvitation({ token })
      navigate(homeFor(result.role), { replace: true })
    } catch (failure) {
      report(failure)
      setError(errorText(failure))
      setBusy(false)
    }
  }

  async function switchAccount() {
    setBusy(true)
    setError('')
    try {
      await logout()
      navigate('/login', { replace: true, state: { from: `/accept-invitation?${params}` } })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa đăng xuất được.')
      setBusy(false)
    }
  }

  return (
    <main className="b2b-scope invitation-page">
      <Card className="invitation-card">
        <h1>Lời mời tham gia tổ chức</h1>
        {!token ? (
          <StatusBanner tone="error">Liên kết thiếu mã lời mời. Hãy mở lại đúng liên kết trong email.</StatusBanner>
        ) : (
          <>
            <p>
              Bạn đang đăng nhập bằng <strong>{email}</strong>. Đây phải là email đã nhận lời mời.
            </p>
            {error && <StatusBanner tone="error">{error}</StatusBanner>}
            <Button variant="primary" wide large disabled={busy} onClick={() => void accept()}>
              {busy ? 'Đang xử lý…' : 'Chấp nhận lời mời'}
            </Button>
            <Button variant="quiet" wide disabled={busy} onClick={() => void switchAccount()}>
              Đăng nhập bằng email khác
            </Button>
          </>
        )}
        <Link to="/home">Về trang chủ</Link>
      </Card>
    </main>
  )
}
