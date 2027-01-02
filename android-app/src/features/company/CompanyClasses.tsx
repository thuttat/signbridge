import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Layers3, Plus } from 'lucide-react'
import { Button } from '../../components/b2b-ui/Button'
import { Field, SearchInput } from '../../components/b2b-ui/Form'
import { Modal } from '../../components/b2b-ui/Modal'
import { Card, EmptyState, ResourceView, StatusBanner, Table } from '../../components/b2b-ui/Surface'
import { ApiError, errorText } from '../classroom/classroom.api'
import { useApp } from '../classroom/classroom.app-context'
import type { R04Client } from '../classroom/classroom.client'
import { useResource } from '../classroom/classroom.resource'
import type { ClassSummary, Member } from '../classroom/classroom.types'
import { normalize } from '../teacher/classes/utils'
import { Enrollment } from '../teacher/enrollment/Enrollment'
import { useCompany } from '../teacher/teacher.context'

async function loadClasses(api: R04Client, organizationId: string) {
  const [classes, teachers] = await Promise.all([
    api.listClasses(organizationId),
    api.listMembers(organizationId, { role: 'teacher', status: 'active' }),
  ])
  return { classes, teachers }
}

const teacherName = (teacher: ClassSummary['teacher']) =>
  teacher ? teacher.displayName || teacher.email : 'Chưa phân công'

function TeacherOptions({ teachers }: { teachers: Member[] }) {
  return (
    <>
      <option value="">Chưa phân công</option>
      {teachers.map((t) => <option key={t.memberId} value={t.memberId}>{t.displayName ?? t.email}</option>)}
    </>
  )
}

export function CompanyClasses() {
  const { organizationId } = useCompany()
  const resource = useResource((api) => loadClasses(api, organizationId), organizationId)
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  return (
    <ResourceView resource={resource}>
      {({ classes, teachers }) => {
        const visible = classes.filter((c) => normalize(c.name).includes(normalize(search)))
        return (
          <div className="stack">
            <div className="section-heading">
              <div>
                <h1>Lớp học</h1>
                <p>Tạo lớp, phân công giáo viên và xếp học viên.</p>
              </div>
              <Button variant="primary" onClick={() => setCreating(true)}>
                <Plus size={18} aria-hidden="true" />
                Tạo lớp
              </Button>
            </div>
            {classes.length > 0 && (
              <SearchInput label="Tìm kiếm lớp học…" value={search} onChange={(e) => setSearch(e.target.value)} />
            )}
            {visible.length ? (
              <Table label="Danh sách lớp">
                <thead>
                  <tr><th scope="col">Lớp</th><th scope="col">Giáo viên</th><th scope="col">Sĩ số</th><th scope="col">Đã hoàn thành</th></tr>
                </thead>
                <tbody>
                  {visible.map((c) => (
                    <tr key={c.classId}>
                      <th scope="row"><Link to={`/company/classes/${c.classId}`}>{c.name}</Link></th>
                      <td>{teacherName(c.teacher)}</td>
                      <td>{c.learnerCount}</td>
                      <td>{c.completedCount}/{c.assignedCount}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <EmptyState icon={Layers3} title={classes.length ? 'Không tìm thấy lớp phù hợp' : 'Chưa có lớp nào'} />
            )}
            {creating && <CreateClass teachers={teachers} onClose={() => setCreating(false)} />}
          </div>
        )
      }}
    </ResourceView>
  )
}

function CreateClass({ teachers, onClose }: { teachers: Member[]; onClose: () => void }) {
  const { api, report, toast } = useApp()
  const { organizationId } = useCompany()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy || !name.trim()) return
    setBusy(true)
    setError('')
    try {
      const result = await api.createClass(organizationId, {
        name: name.trim(),
        ...(teacherId ? { teacherMemberId: teacherId } : {}),
      })
      toast('Đã tạo lớp')
      navigate(`/company/classes/${result.classId}`)
    } catch (failure) {
      report(failure)
      setError(errorText(failure))
      setBusy(false)
    }
  }

  return (
    <Modal title="Tạo lớp" onClose={() => { if (!busy) onClose() }}>
      <form className="compact-stack" onSubmit={submit}>
        {error && <StatusBanner tone="error">{error}</StatusBanner>}
        <Field label="Tên lớp">
          <input autoFocus required maxLength={200} value={name} disabled={busy} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Giáo viên phụ trách">
          <select className="company-select" value={teacherId} disabled={busy} onChange={(e) => setTeacherId(e.target.value)}>
            <TeacherOptions teachers={teachers} />
          </select>
        </Field>
        <div className="modal-actions">
          <Button onClick={onClose} disabled={busy}>Hủy</Button>
          <Button type="submit" variant="primary" disabled={busy || !name.trim()}>{busy ? 'Đang tạo…' : 'Tạo lớp'}</Button>
        </div>
      </form>
    </Modal>
  )
}

export function CompanyClassDetail() {
  const { classId = '' } = useParams()
  const { organizationId } = useCompany()
  const resource = useResource(async (api) => {
    const { classes, teachers } = await loadClasses(api, organizationId)
    const info = classes.find((c) => c.classId === classId)
    if (!info) throw new ApiError('NOT_FOUND')
    return { info, teachers }
  }, classId)
  return (
    <ResourceView resource={resource}>
      {({ info, teachers }) => <ClassDetail key={info.classId} info={info} teachers={teachers} />}
    </ResourceView>
  )
}

function ClassDetail({ info, teachers }: { info: ClassSummary; teachers: Member[] }) {
  const { api, report, toast } = useApp()
  const { organizationId } = useCompany()
  const [saved, setSaved] = useState(info.teacher?.memberId ?? '')
  const [teacherId, setTeacherId] = useState(saved)
  const [count, setCount] = useState(info.learnerCount)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setBusy(true)
    setError('')
    try {
      await api.setClassTeacher(organizationId, info.classId, { teacherMemberId: teacherId || null })
      setSaved(teacherId)
      toast('Đã cập nhật giáo viên phụ trách')
    } catch (failure) {
      report(failure)
      setError(errorText(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <Link className="back-link" to="/company/classes">
        <ArrowLeft size={18} aria-hidden="true" />
        Danh sách lớp
      </Link>
      <Card className="company-class-head">
        <h1>{info.name}</h1>
        <p>Sĩ số: {count} · Đã hoàn thành {info.completedCount}/{info.assignedCount} lượt bài</p>
        <div className="inline-actions">
          <select className="company-select" aria-label="Giáo viên phụ trách" value={teacherId} disabled={busy}
            onChange={(e) => setTeacherId(e.target.value)}>
            <TeacherOptions teachers={teachers} />
          </select>
          <Button variant="primary" disabled={busy || teacherId === saved} onClick={() => void save()}>
            {busy ? 'Đang lưu…' : 'Lưu giáo viên'}
          </Button>
        </div>
        {error && <StatusBanner tone="error">{error}</StatusBanner>}
      </Card>
      <Enrollment classId={info.classId} ownerView onChange={(n) => setCount((value) => value + n)} />
    </div>
  )
}
