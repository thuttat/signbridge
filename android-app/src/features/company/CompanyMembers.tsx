import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus, UsersRound } from 'lucide-react'
import { Button, Segmented } from '../../components/b2b-ui/Button'
import { Field, SearchInput } from '../../components/b2b-ui/Form'
import { ConfirmDialog, Modal } from '../../components/b2b-ui/Modal'
import { Badge, EmptyState, ResourceView, StatusBanner, Table } from '../../components/b2b-ui/Surface'
import { errorCode, errorText } from '../classroom/classroom.api'
import { useApp } from '../classroom/classroom.app-context'
import { useResource } from '../classroom/classroom.resource'
import type { Member, MemberStatus, Organization } from '../classroom/classroom.types'
import { useCompany } from '../teacher/teacher.context'
import { filterMembers, memberStatusLabel } from '../teacher/enrollment/utils'

type Tab = 'teacher' | 'learner'

export function CompanyMembers() {
  const { organizationId } = useCompany()
  const [tab, setTab] = useState<Tab>('teacher')
  const resource = useResource(async (api) => {
    const [company, members] = await Promise.all([api.getOrganization(), api.listMembers(organizationId)])
    return { company, members }
  }, organizationId)
  return (
    <ResourceView resource={resource}>
      {({ company, members }) => (
        <Roster company={company} members={members} tab={tab} setTab={setTab} reload={resource.retry} />
      )}
    </ResourceView>
  )
}

/** Người được thêm nhưng chưa bấm nhận lời mời trong email. */
const isPending = (row: Member) => row.status === 'invited' || (row.status === 'active' && row.userId === null)

function Roster({ company, members, tab, setTab, reload }: {
  company: Organization
  members: Member[]
  tab: Tab
  setTab: (tab: Tab) => void
  reload: () => void
}) {
  const { api, report, toast } = useApp()
  const { organizationId } = company
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<MemberStatus | 'all'>('all')
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<Member>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>()
  const noun = tab === 'teacher' ? 'giáo viên' : 'học viên'
  const visible = filterMembers(
    members.filter((m) => m.role === tab && (status === 'all' || m.status === status)),
    search,
  )

  async function run(action: () => Promise<unknown>, done: string) {
    if (busy) return
    setBusy(true)
    setError(undefined)
    try {
      await action()
      toast(done)
      setRemoving(undefined)
      reload()
    } catch (failure) {
      report(failure)
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  const planReason = tab === 'learner' && !company.subscriptionActive
    ? 'Cần gói đang hoạt động để thêm học viên.' : undefined

  return (
    <div className="stack">
      <div className="section-heading">
        <div>
          <h1>Thành viên</h1>
          <p>
            {company.subscriptionActive
              ? `Đang dùng ${company.seatsUsed}/${company.seatLimit} suất học viên.`
              : 'Trung tâm chưa có gói đang hoạt động.'}
          </p>
        </div>
        <Button variant="primary" reason={planReason} onClick={() => setAdding(true)}>
          <UserPlus size={18} aria-hidden="true" />
          {tab === 'teacher' ? 'Mời giáo viên' : 'Thêm học viên'}
        </Button>
      </div>
      {planReason && <StatusBanner tone="warning">{planReason}</StatusBanner>}
      <Segmented
        label="Loại thành viên"
        value={tab}
        onChange={(value) => { setTab(value); setError(undefined) }}
        options={[{ value: 'teacher', label: 'Giáo viên' }, { value: 'learner', label: 'Học viên' }]}
      />
      <div className="inline-actions">
        <SearchInput label="Tìm theo tên hoặc email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="company-select" aria-label="Trạng thái" value={status}
          onChange={(e) => setStatus(e.target.value as MemberStatus | 'all')}>
          <option value="all">Tất cả trạng thái</option>
          {Object.entries(memberStatusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {!removing && error !== undefined && <StatusBanner tone="error">{errorText(error)}</StatusBanner>}
      {visible.length ? (
        <Table label={`Danh sách ${noun}`}>
          <thead>
            <tr><th scope="col">Họ tên</th><th scope="col">Email</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.memberId}>
                <th scope="row">{row.displayName ?? row.email}</th>
                <td>{row.email}</td>
                <td>
                  <Badge tone={row.status === 'inactive' ? 'neutral' : isPending(row) ? 'warning' : 'success'}>
                    {isPending(row) ? 'Chưa nhận lời mời' : memberStatusLabel[row.status]}
                  </Badge>
                </td>
                <td>
                  <div className="inline-actions">
                    {row.status === 'inactive' ? (
                      <Button disabled={busy} onClick={() => void run(
                        () => api.reactivateMember(organizationId, row.memberId), 'Đã kích hoạt lại')}>
                        Kích hoạt lại
                      </Button>
                    ) : (
                      <>
                        {isPending(row) && (
                          <Button disabled={busy} onClick={() => void run(
                            () => api.resendInvitation(organizationId, row.memberId), 'Đã gửi lại lời mời')}>
                            Gửi lại lời mời
                          </Button>
                        )}
                        <Button variant="quiet" disabled={busy} onClick={() => { setError(undefined); setRemoving(row) }}>
                          Ngừng kích hoạt
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <EmptyState icon={UsersRound} title={`Không có ${noun} phù hợp`} />
      )}
      {adding && (
        <AddMember tab={tab} organizationId={organizationId} onClose={() => setAdding(false)} onDone={reload} />
      )}
      {removing && (
        <ConfirmDialog
          title="Ngừng kích hoạt thành viên?"
          description={`${removing.displayName ?? removing.email} sẽ không còn truy cập được trung tâm${removing.role === 'learner' ? ' và được gỡ khỏi các lớp' : ''}.`}
          confirmLabel="Ngừng kích hoạt"
          danger
          busy={busy}
          onClose={() => { setRemoving(undefined); setError(undefined) }}
          onConfirm={() => void run(() => api.deleteMember(organizationId, removing.memberId), 'Đã ngừng kích hoạt')}
        >
          {error !== undefined && (
            <StatusBanner tone="error">
              {errorText(error)}{' '}
              {errorCode(error) === 'TEACHER_HAS_CLASSES' && <Link to="/company/classes">Mở danh sách lớp</Link>}
            </StatusBanner>
          )}
        </ConfirmDialog>
      )}
    </div>
  )
}

function AddMember({ tab, organizationId, onClose, onDone }: {
  tab: Tab
  organizationId: string
  onClose: () => void
  onDone: () => void
}) {
  const { api, report, toast } = useApp()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const input = { email: email.trim().toLowerCase() }
    try {
      await (tab === 'teacher' ? api.inviteTeacher(organizationId, input) : api.addLearner(organizationId, input))
      toast(`Đã gửi lời mời tới ${input.email}`)
      onClose()
      onDone()
    } catch (failure) {
      report(failure)
      setError(errorText(failure))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={tab === 'teacher' ? 'Mời giáo viên' : 'Thêm học viên'}
      description="Hệ thống gửi email mời. Người nhận đăng nhập bằng đúng email này để tham gia."
      onClose={() => { if (!busy) onClose() }}
    >
      <form className="compact-stack" onSubmit={submit}>
        {error && <StatusBanner tone="error">{error}</StatusBanner>}
        <Field label="Email">
          <input type="email" autoFocus required maxLength={254} value={email} disabled={busy}
            onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <div className="modal-actions">
          <Button onClick={onClose} disabled={busy}>Hủy</Button>
          <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi lời mời'}</Button>
        </div>
      </form>
    </Modal>
  )
}
