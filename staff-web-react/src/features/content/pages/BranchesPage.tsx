import { useState } from 'react'
import {
  http,
  useResource,
  useSave,
  rows,
  keyOf,
  text,
  routeId,
  upload,
  type Row,
} from '@/services/api/workflow'
import {
  search,
  select,
  table,
  dialog,
  field,
  formSelect,
  values,
  formActions,
  feedback,
} from '@/shared/workflow'
import { useStaffAuth } from '@/features/auth/hooks/useStaffAuth'
function mapsLink(value: string) {
  try {
    const u = new URL(value)
    return (
      u.protocol === 'https:' &&
      (u.hostname === 'maps.app.goo.gl' ||
        (u.hostname === 'goo.gl' && u.pathname.startsWith('/maps/')) ||
        (/^(?:www\.|maps\.)?google\.(?:com|com\.vn|vn)$/.test(u.hostname) &&
          (u.hostname.startsWith('maps.') || u.pathname.startsWith('/maps'))))
    )
  } catch {
    return false
  }
}
export function BranchesPage() {
  const { can } = useStaffAuth(),
    [q, setQ] = useState(''),
    [active, setActive] = useState(''),
    [edit, setEdit] = useState<Row | null>(null),
    [error, setError] = useState('')
  const path = '/staff/cms/branches',
    list = useResource(path, { q, isActive: active }),
    save = useSave(),
    close = () => setEdit(null)
  const open = (r: Row) => {
    setError('')
    save.reset()
    setEdit(r)
  }
  return (
    <section className="wf">
      <h1>Hệ thống cơ sở</h1>
      <div className="wf-bar">
        {search('Tìm cơ sở', q, setQ)}
        {select(
          'Trạng thái',
          active,
          setActive,
          [
            ['true', 'Hoạt động'],
            ['false', 'Tạm dừng'],
          ],
          'Tất cả',
        )}
        {can('branches.create') && (
          <button className="primary" onClick={() => open({})}>
            Thêm cơ sở
          </button>
        )}
      </div>
      {feedback(list)}
      {table(
        ['Cơ sở', 'Địa chỉ', 'Điện thoại', 'Bản đồ', 'Thứ tự', 'Trạng thái', ''],
        rows(list.data).map((r) => ({
          key: keyOf(r, 'id'),
          cells: [
            text(r, 'name'),
            text(r, 'address'),
            text(r, 'phone'),
            mapsLink(text(r, 'googleMapsUrl')) ? (
              <a target="_blank" rel="noreferrer" href={text(r, 'googleMapsUrl')}>
                Xem bản đồ
              </a>
            ) : (
              '—'
            ),
            text(r, 'displayOrder'),
            r.isActive ? 'Hoạt động' : 'Tạm dừng',
            can('branches.update') && <button onClick={() => open(r)}>Sửa</button>,
          ],
        })),
      )}
      {edit &&
        dialog(
          edit.id ? 'Sửa cơ sở' : 'Thêm cơ sở',
          close,
          <form
            onSubmit={(e) => {
              const f = values(e)
              if (!mapsLink(f.googleMapsUrl)) {
                setError('Nhập liên kết HTTPS từ Google Maps.')
                return
              }
              save.mutate(
                async () => {
                  const { image, ...rest } = f,
                    payload: Row = {
                      ...rest,
                      isActive: !!f.isActive,
                      showOnMap: !!f.showOnMap,
                      showInSchedule: !!f.showInSchedule,
                      displayOrder: Number(f.displayOrder),
                    },
                    file = image as unknown as File
                  if (file?.size) payload.imageFileId = await upload(file, 'BRANCH_IMAGE')
                  return edit.id
                    ? http.put(path + '/' + routeId(String(edit.id)), payload)
                    : http.post(path, payload)
                },
                { onSuccess: close },
              )
            }}
          >
            <div className="wf-grid">
              {[
                ['Tên cơ sở', 'name'],
                ['Tên viết tắt', 'shortLabel'],
                ['Địa chỉ', 'address'],
                ['Tỉnh / Thành phố', 'city'],
                ['Quận / Huyện', 'district'],
                ['Điện thoại', 'phone'],
                ['Email', 'email'],
                ['Giờ làm việc', 'workingHours'],
                ['Liên kết Google Maps', 'googleMapsUrl'],
              ].map(([l, k]) => (
                <div key={k}>
                  {field(
                    l,
                    k,
                    edit[k],
                    k === 'email' ? 'email' : k === 'googleMapsUrl' ? 'url' : 'text',
                    ['name', 'address', 'googleMapsUrl'].includes(k),
                  )}
                </div>
              ))}
              {formSelect(
                'Hình thức',
                'studyMode',
                [
                  ['Offline', 'Trực tiếp'],
                  ['Online', 'Trực tuyến'],
                ],
                text(edit, 'studyMode') || 'Offline',
              )}
              {field('Thứ tự hiển thị', 'displayOrder', edit.displayOrder ?? 1, 'number', true, {
                min: 1,
              })}
              <label className="wf-field">
                Ảnh cơ sở
                <input type="file" accept="image/*" name="image" />
              </label>
              {[
                ['Hoạt động', 'isActive'],
                ['Hiển thị trên bản đồ', 'showOnMap'],
                ['Hiển thị trên lịch', 'showInSchedule'],
              ].map(([l, k]) => (
                <label key={k}>
                  <input type="checkbox" name={k} defaultChecked={edit[k] !== false} /> {l}
                </label>
              ))}
            </div>
            {error && <p role="alert">{error}</p>}
            {feedback(save)}
            {formActions(close, save.isPending)}
          </form>,
        )}
    </section>
  )
}
