import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import { ChartColumn, Layers3, Settings, Users } from 'lucide-react'
import { DesktopPortalLayout } from '../../components/layout/DesktopPortalLayout'
import { ResourceView, Toast } from '../../components/b2b-ui/Surface'
import { apiRequest } from '../../lib/api-client'
import type { OrganizationOutletContext } from '../../routes/OrganizationRoleRoute'
import { PortalLogout } from '../auth/components/PortalLogout'
import { useApp } from '../classroom/classroom.app-context'
import { useResource } from '../classroom/classroom.resource'
import type { MyOrganization } from '../settings/subscriptions.api'
import { CompanyContext } from '../teacher/teacher.context'
import './company.css'

const companyNav = [
  { to: '/company', label: 'Tổng quan', icon: ChartColumn, end: true },
  { to: '/company/members', label: 'Thành viên', icon: Users },
  { to: '/company/classes', label: 'Lớp học', icon: Layers3 },
  { to: '/settings/organization', label: 'Tổ chức và gói', icon: Settings },
]

export function CompanyLayout() {
  const context = useOutletContext<OrganizationOutletContext>()
  const { message } = useApp()
  const { pathname } = useLocation()
  const company = useResource((api) => api.getOrganization())
  const section = pathname.includes('/members') ? 'Thành viên'
    : pathname.includes('/classes') ? 'Lớp học' : 'Tổng quan'

  return (
    <DesktopPortalLayout
      organizationName={context.organization.name}
      portalTitle="Quản trị trung tâm"
      currentSection={section}
      navItems={companyNav}
      headerRight={<PortalLogout />}
    >
      <ResourceView resource={company}>
        {(data) => (
          <CompanyContext.Provider value={data}>
            <Outlet context={context} />
          </CompanyContext.Provider>
        )}
      </ResourceView>
      <Toast message={message} />
    </DesktopPortalLayout>
  )
}

interface Progress {
  assignedCount: number
  completedCount: number
  classes: { classId: string; name: string; teacher: { email: string; displayName: string | null } | null; assignedCount: number; completedCount: number }[]
}

function SeatCount({ org }: { org: MyOrganization }) {
  return <article className="company-card"><small>Suất học viên đang dùng</small>
    <strong>{org.seatsUsed}{org.seatLimit !== null && ' / ' + org.seatLimit}</strong>
    <small>{org.seatLimit === null ? 'Chưa có hạn mức từ gói đang hoạt động' : 'Mỗi học viên đang hoạt động dùng một suất'}</small></article>
}

export function CompanyDashboard() {
  const { organization: org } = useOutletContext<OrganizationOutletContext>()
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const days = period === 'week' ? 7 : 30
  const [result, setResult] = useState<{ days: number; data?: Progress; error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    apiRequest<Progress>(`/organizations/${encodeURIComponent(org.id)}/progress?days=${days}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult({ days, data }) })
      .catch(failure => { if (!controller.signal.aborted) setResult({ days, error: failure instanceof Error ? failure.message : 'Chưa tải được tiến độ.' }) })
    return () => controller.abort()
  }, [org.id, days])
  const current = result?.days === days ? result : undefined
  const rows = current?.data?.classes ?? []
  const done = current?.data?.completedCount ?? 0
  const total = current?.data?.assignedCount ?? 0
  const percent = (part: number, whole: number) => whole ? Math.round(part * 100 / whole) : 0
  return <>
    <div className="company-title"><div><h1>Tiến độ học tập</h1><p>{org.name}</p>
        <p><Link to="/plans?type=business">{org.planId ? 'Xem gói doanh nghiệp' : 'Mua gói cho trung tâm'}</Link></p></div>
      <div className="company-switch" aria-label="Khoảng thời gian">{(['week','month'] as const).map(p =>
        <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)}>{p === 'week' ? '7 ngày' : '30 ngày'}</button>)}</div></div>
    {current?.error && <p role="alert">{current.error}</p>}
    {!current && <p role="status">Đang tải tiến độ…</p>}
    <section className="company-metrics" aria-label="Chỉ số">
      <article className="company-card"><small>Hoàn thành</small><strong>{percent(done, total)}%</strong><small>{done} / {total} lượt bài đã giao</small></article>
      <article className="company-card"><small>Chưa hoàn thành</small><strong>{total - done}</strong><small>Lượt bài cần hoàn thành</small></article>
      <SeatCount org={org} />
    </section>
    <h2>Tiến độ theo lớp</h2>
    <div className="company-table"><table><thead><tr><th>Lớp</th><th>Phụ trách</th><th>Đã hoàn thành</th><th>Tiến độ</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.classId}><th scope="row"><Link to={`/company/classes/${row.classId}`}>{row.name}</Link></th><td>{row.teacher?.displayName || row.teacher?.email || 'Chưa phân công'}</td><td>{row.completedCount} / {row.assignedCount}</td>
          <td><progress aria-label={row.name} value={row.completedCount} max={row.assignedCount || 1} /> {percent(row.completedCount, row.assignedCount)}%</td></tr>)}</tbody></table></div>
  </>
}
