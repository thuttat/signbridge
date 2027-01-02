import { Outlet, useLocation } from 'react-router-dom'
import { Clapperboard, FileSignature, Languages, UserRound } from 'lucide-react'
import { DesktopPortalLayout } from '../../components/layout/DesktopPortalLayout'
import { getStoredSession } from '../auth/auth.service'
import { PortalLogout } from '../auth/components/PortalLogout'
import { StaffRoute } from './StaffRoute'

const motion = { to: '/admin/motions', label: 'Video và motion', icon: Clapperboard }
const contracts = { to: '/admin/organizations', label: 'Hợp đồng tổ chức', icon: FileSignature }
const review = { to: '/review/translations', label: 'Duyệt câu chuyển đổi', icon: Languages }
const account = { to: '/settings', label: 'Tài khoản', icon: UserRound, end: true }

export function AdminLayout({ qa = false }: { qa?: boolean }) {
  const { pathname } = useLocation()
  return (
    <StaffRoute qa={qa}>
      <Shell pathname={pathname} />
    </StaffRoute>
  )
}

function Shell({ pathname }: { pathname: string }) {
  // QA chỉ được duyệt câu, không thấy các mục của admin.
  const isQa = getStoredSession()?.user.role === 'qa'
  const items = isQa ? [review, account] : [motion, contracts, review, account]
  return (
    <DesktopPortalLayout
      organizationName="SignBridge"
      portalTitle="Quản trị hệ thống"
      currentSection={items.find((item) => item.to === pathname)?.label ?? ''}
      navItems={items}
      headerRight={<PortalLogout />}
    >
      <Outlet />
    </DesktopPortalLayout>
  )
}
