import { describe, expect, it } from 'vitest'
import { securityNotices } from '../security-notices'

const SCAN = {
  id: 's-1',
  status: 'done',
  message: '',
  project_map: { files: 3, areas: [{ path: '', files: 3, spots: [] }], more_areas: 0 },
}
const overview = (fields: object) =>
  ({ latest_scan: SCAN, scan_under_way: null, settings: { scan_on_push: true, schedule: 'daily' }, ...fields }) as never

describe('securityNotices', () => {
  it('should say nothing when the last scan went well and kept its map', () => {
    expect(securityNotices(overview({}))).toEqual([])
  })

  it('should put a failed scan first, with its reason and a way to try again', () => {
    const notices = securityNotices(
      overview({
        latest_scan: { ...SCAN, status: 'failed', message: 'The code could not be copied in.' },
        settings: { scan_on_push: false, schedule: 'off' },
      }),
    )

    expect(notices.map((notice) => notice.key)).toEqual(['failed', 'off'])
    expect(notices[0]).toMatchObject({ description: 'The code could not be copied in.', offersScan: true })
  })

  it('should explain a map drawn from findings alone, until a scan keeps one', () => {
    const [notice] = securityNotices(overview({ latest_scan: { ...SCAN, project_map: undefined } }))

    expect(notice).toMatchObject({ key: 'no-map', variant: 'neutral', dismissKey: 'security:no-map:s-1' })
  })

  it('should not offer a scan while one is under way', () => {
    const [notice] = securityNotices(
      overview({ latest_scan: { ...SCAN, status: 'failed' }, scan_under_way: { status: 'running' } }),
    )

    expect(notice?.offersScan).toBe(false)
  })
})
