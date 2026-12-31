import { appOverlayOf, NO_OVERLAY } from '../app-overlay'

describe('appOverlayOf', () => {
  it('should keep an open overlay with its shade', () => {
    expect(
      appOverlayOf({ open: true, background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px) saturate(120%)' }),
    ).toEqual({
      open: true,
      background: 'rgba(0, 0, 0, 0.5)',
      backdropFilter: 'blur(4px) saturate(120%)',
    })
  })

  it('should read anything but an open one as none', () => {
    expect(appOverlayOf({ open: false, background: 'red' })).toEqual(NO_OVERLAY)
    expect(appOverlayOf('open')).toEqual(NO_OVERLAY)
    expect(appOverlayOf(null)).toEqual(NO_OVERLAY)
  })

  it('should refuse a shade that could reach a URL', () => {
    const overlay = appOverlayOf({ open: true, background: 'url(https://x.test/a.png)', backdropFilter: 'url(#f)' })
    expect(overlay).toEqual({ open: true, background: 'transparent', backdropFilter: 'none' })
  })
})
