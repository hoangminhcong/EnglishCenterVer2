import { PageHeader } from '@/shared/components/PageHeader'
import { useMutation } from '@tanstack/react-query'
import { useStaffAuth } from '@/features/auth/hooks/useStaffAuth'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  useResource,
  useSave,
  rows,
  text,
  keyOf,
  routeId,
  http,
  upload,
  asMoney,
  type Row,
} from '@/services/api/workflow'
import {
  select,
  tabs,
  search,
  table,
  field,
  dialog,
  feedback,
  formSelect,
  formActions,
  choices,
  values,
  translated,
  courseStates,
  comboStates,
} from '@/shared/workflow'
export function CoursesPage() {
  const { can } = useStaffAuth(),
    details = useMutation({ mutationFn: (read: () => Promise<unknown>) => read() })
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'combo' ? 'combo' : 'course',
    [q, setQ] = useState(''),
    [status, setStatus] = useState(''),
    [page, setPage] = useState(1),
    [item, setItem] = useState<Row | null>(null),
    [order, setOrder] = useState<string[]>([]),
    [pick, setPick] = useState(''),
    [error, setError] = useState('')
  const combo = tab === 'combo',
    path = combo ? '/staff/course-combos' : '/staff/courses',
    states = combo ? comboStates : courseStates
  const list = useResource(path, {
      q,
      status,
      page,
      pageSize: 25,
      context: combo ? undefined : 'MANAGE',
    }),
    catalog = useResource(
      '/staff/courses',
      { context: 'COMBO_EDIT', pageSize: 1000 },
      combo && item !== null,
    )
  const options = rows(catalog.data),
    data = rows(list.data),
    save = useSave()
  const close = () => setItem(null)
  const open = (r: Row = {}) => {
    setError('')
    setPick('')
    save.reset()
    setItem(r)
    setOrder(
      Array.isArray(r.courseIds)
        ? r.courseIds.map(String)
        : rows(r.orderedCourses).map((c) => keyOf(c, 'courseId')),
    )
  }
  const edit = Boolean(item && item.id)
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    const f = values(e)
    if (combo && order.length < 2) {
      setError('Chọn ít nhất hai khóa khác nhau.')
      return
    }
    save.mutate(
      async () => {
        let payload: Row
        if (combo)
          payload = {
            name: f.name,
            priceVnd: Number(f.priceVnd),
            status: f.status,
            courseIds: order,
          }
        else {
          payload = {
            sessionsCount: Number(f.sessionsCount),
            listedTuitionVnd: f.listedTuitionVnd === '' ? null : Number(f.listedTuitionVnd),
            shortDescription: f.shortDescription,
          }
          if (edit) payload.status = f.status
          else
            Object.assign(payload, {
              name: f.name,
              minEntryScore: Number(f.minEntryScore),
              passingScore: Number(f.passingScore),
            })
          const file = f.image as unknown as File
          if (file?.size) payload.thumbnailFileId = await upload(file, 'COURSE_THUMBNAIL')
        }
        return edit
          ? http.put(path + '/' + routeId(String(item?.id)), { ...payload, version: item?.version })
          : http.post(path, payload)
      },
      { onSuccess: close },
    )
  }
  const move = (idx: number, by: number) => {
    const copy = [...order]
    ;[copy[idx], copy[idx + by]] = [copy[idx + by], copy[idx]]
    setOrder(copy)
  }
  return (
    <section className="wf course-admin">
      <PageHeader
        title="Quản lý khóa học TOEIC"
        badge={
          <span className="count-badge">
            {Number((list.data as Row)?.filteredTotal ?? data.length)}{' '}
            {combo ? 'combo' : 'khóa học'}
          </span>
        }
        actions={
          <>
            <button className="primary" disabled={!can('courses.create')} onClick={() => open()}>
              + Thêm {combo ? 'combo' : 'khóa học'}
            </button>
          </>
        }
      />
      {tabs(
        [
          ['course', 'Khóa học'],
          ['combo', 'Combo khóa học'],
        ],
        tab,
        (v) => {
          setParams(v === 'combo' ? { tab: v } : {})
          setPage(1)
          setQ('')
          setStatus('')
        },
      )}
      <div key={tab} className="tab-panel">
        <div className="wf-bar">
          {search(combo ? 'Tìm tên combo' : 'Tìm tên khóa học', q, (v) => {
            setQ(v)
            setPage(1)
          })}
          {select(
            'Trạng thái',
            status,
            (v) => {
              setStatus(v)
              setPage(1)
            },
            states,
            'Tất cả',
          )}
        </div>
        {feedback(list, details)}
        {table(
          combo
            ? [
                'Tên combo',
                'Lộ trình theo thứ tự',
                'Khóa xếp lớp đầu tiên',
                'Học phí',
                'Trạng thái',
                'Thao tác',
              ]
            : [
                'Tên khóa',
                'Điểm đầu vào',
                'Điểm đầu ra',
                'Số buổi',
                'Học phí niêm yết',
                'Trạng thái',
                'Thao tác',
              ],
          data.map((r) => {
            const parts = rows(r.orderedCourses)
            return {
              key: String(r.id),
              cells: [
                text(r, 'name'),
                ...(combo
                  ? [
                      parts.map((c) => text(c, 'name', 'courseName')).join(' → '),
                      text(parts[0] ?? {}, 'name', 'courseName') || text(r, 'firstCourseId'),
                      <strong className="course-price">{asMoney(r.priceVnd)}</strong>,
                    ]
                  : [
                      text(r, 'minEntryScore'),
                      text(r, 'passingScore'),
                      text(r, 'sessionsCount'),
                      <strong className="course-price">{asMoney(r.listedTuitionVnd)}</strong>,
                    ]),
                translated(text(r, 'status'), states),
                <button
                  disabled={!can('courses.update') || details.isPending}
                  onClick={() =>
                    combo
                      ? details.mutate(() => http.get(path + '/' + routeId(String(r.id))), {
                          onSuccess: (result) => open({ ...r, ...(result as Row) }),
                        })
                      : open(r)
                  }
                >
                  Sửa
                </button>,
              ],
            }
          }),
        )}
        <div className="wf-pagination">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Trước
          </button>
          Trang {page}
          <button disabled={data.length < 25} onClick={() => setPage(page + 1)}>
            Sau
          </button>
        </div>
      </div>
      {item &&
        dialog(
          (edit ? 'Sửa ' : 'Thêm ') + (combo ? 'combo khóa học' : 'khóa học TOEIC'),
          close,
          <form onSubmit={submit}>
            <div className="wf-grid course-form">
              {field(combo ? 'Tên combo' : 'Tên khóa học', 'name', item.name, 'text', true, {
                readOnly: edit && !combo,
              })}
              {combo ? (
                <>
                  {field('Học phí combo (VNĐ)', 'priceVnd', item.priceVnd, 'number', true, {
                    min: 0,
                  })}
                  {formSelect('Trạng thái', 'status', states, text(item, 'status') || 'ACTIVE')}
                  <div className="wf-wide combo-sequence">
                    {select(
                      'Chọn khóa',
                      pick,
                      setPick,
                      choices(
                        options.filter((c) => !order.includes(String(c.id))),
                        'id',
                        'name',
                      ),
                    )}
                    <button
                      type="button"
                      disabled={!pick}
                      onClick={() => {
                        setOrder([...order, pick])
                        setPick('')
                      }}
                    >
                      Thêm khóa vào combo
                    </button>
                    <ol>
                      {order.map((id, i) => (
                        <li key={id} className="wf-buttons">
                          {i + 1}. {text(options.find((c) => c.id === id) ?? {}, 'name') || id}{' '}
                          {i === 0 && '(Xếp lớp đầu tiên)'}{' '}
                          <button
                            type="button"
                            aria-label="Đưa lên"
                            disabled={i === 0}
                            onClick={() => move(i, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label="Đưa xuống"
                            disabled={i === order.length - 1}
                            onClick={() => move(i, 1)}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => setOrder(order.filter((x) => x !== id))}
                          >
                            Gỡ
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                </>
              ) : (
                <>
                  {field(
                    'Điểm đầu vào tối thiểu',
                    'minEntryScore',
                    item.minEntryScore,
                    'number',
                    true,
                    { min: 0, max: 990, readOnly: edit },
                  )}
                  {field('Điểm đầu ra', 'passingScore', item.passingScore, 'number', true, {
                    min: 0,
                    max: 990,
                    readOnly: edit,
                  })}
                  {field('Tổng số buổi', 'sessionsCount', item.sessionsCount, 'number', true, {
                    min: 1,
                  })}
                  {field(
                    'Học phí niêm yết (VNĐ)',
                    'listedTuitionVnd',
                    item.listedTuitionVnd,
                    'number',
                    false,
                    { min: 0 },
                  )}
                  {edit && formSelect('Trạng thái', 'status', states, text(item, 'status'))}
                  <label className="wf-field wf-wide">
                    Mô tả tóm tắt
                    <textarea
                      name="shortDescription"
                      defaultValue={text(item, 'shortDescription')}
                    />
                  </label>
                  <label className="wf-field wf-wide upload-field">
                    Ảnh đại diện khóa học
                    <input name="image" type="file" accept="image/*" />
                  </label>
                </>
              )}
            </div>
            {error && <p role="alert">{error}</p>}
            {feedback(save, catalog)}
            {formActions(
              close,
              save.isPending,
              edit ? 'Lưu thay đổi' : combo ? 'Tạo combo' : 'Tạo khóa học',
            )}
          </form>,
        )}
    </section>
  )
}
