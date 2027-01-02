import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { Button } from '../../../components/b2b-ui/Button'
import { useApp } from '../../classroom/classroom.app-context'
import { logout } from '../auth.service'

/** Nút đăng xuất dùng chung cho các cổng desktop. */
export function PortalLogout() {
  const { logout: leave } = useApp()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run() {
    setBusy(true)
    setError('')
    try {
      await logout()
      leave()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa đăng xuất được.')
      setBusy(false)
    }
  }
  return (
    <div className="inline-actions">
      {error && <span role="alert">{error}</span>}
      <Button variant="quiet" disabled={busy} onClick={() => void run()}>
        <LogOut size={16} aria-hidden="true" />
        Đăng xuất
      </Button>
    </div>
  )
}
