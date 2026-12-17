import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveSnapshot, snapshotBlob, snapshotFilename } from './save-snapshot'

const PNG = { dataUrl: 'data:image/png;base64,iVBORw0KGgo=', format: 'png' as const, width: 1, height: 1 }

describe('snapshotFilename', () => {
  it('should name the file after the view', () => {
    expect(snapshotFilename('My Stay — Dashboard Redesign', 1, 'png')).toBe('my-stay-dashboard-redesign.png')
  })

  it('should carry the version past the first', () => {
    expect(snapshotFilename('Dashboard', 3, 'png')).toBe('dashboard-v3.png')
    expect(snapshotFilename('Dashboard', undefined, 'svg')).toBe('dashboard.svg')
  })

  it('should still name a view with an unusable title', () => {
    expect(snapshotFilename('— — —', 1, 'png')).toBe('view.png')
  })
})

describe('snapshotBlob', () => {
  it('should turn a base64 png into its bytes', () => {
    const blob = snapshotBlob(PNG)
    expect(blob?.type).toBe('image/png')
    expect(blob?.size).toBe(8)
  })

  it('should turn an encoded svg into its text', () => {
    const blob = snapshotBlob({
      dataUrl: 'data:image/svg+xml;charset=utf-8,%3Csvg%3E',
      format: 'svg',
      width: 1,
      height: 1,
    })
    expect(blob?.type).toBe('image/svg+xml')
    expect(blob?.size).toBe(5)
  })

  it('should give up on a url that is not one', () => {
    expect(snapshotBlob({ ...PNG, dataUrl: 'data:image/png;base64' })).toBeNull()
  })
})

describe('saveSnapshot', () => {
  const { createObjectURL, revokeObjectURL } = URL

  afterEach(() => {
    vi.restoreAllMocks()
    Object.assign(URL, { createObjectURL, revokeObjectURL })
  })

  it('should offer the picture as a download, never as a page, where no object urls are made', () => {
    Object.assign(URL, { createObjectURL: undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('dashboard-v2.png')
      expect(this.href).toContain('data:image/png')
    })

    saveSnapshot(PNG, 'Dashboard', 2)

    expect(click).toHaveBeenCalledTimes(1)
    expect(document.querySelector('a[download]')).toBeNull()
  })

  it('should hand a phone a blob rather than a data url', () => {
    /* A phone browser opens a data URL in a tab where it saves a blob,
     * and a multi-megabyte string is not something to hang on an
     * element. */
    vi.useFakeTimers()
    const create = vi.fn(() => 'blob:snapshot')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.href).toBe('blob:snapshot')
    })

    saveSnapshot(PNG, 'Dashboard', 1)
    expect(click).toHaveBeenCalledTimes(1)
    expect(create).toHaveBeenCalledTimes(1)

    vi.runAllTimers()
    expect(revoke).toHaveBeenCalledWith('blob:snapshot')
    vi.useRealTimers()
  })
})
