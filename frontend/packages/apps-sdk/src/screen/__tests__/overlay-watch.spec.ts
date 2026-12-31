// @vitest-environment jsdom
import { OverlayWatch } from '../overlay-watch'

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)))

describe('OverlayWatch', () => {
  afterEach(() => document.body.replaceChildren())

  it("should tell Studio when the kit's overlay opens and closes, with its shade", async () => {
    const told: unknown[] = []
    const watch = new OverlayWatch(document, (overlay) => told.push(overlay))

    const overlay = document.createElement('div')
    overlay.className = 'chakra-modal__overlay'
    overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.5)'
    document.body.append(overlay)
    await nextFrame()
    expect(told).toEqual([{ open: true, background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'none' }])

    overlay.remove()
    await nextFrame()
    expect(told.at(-1)).toEqual({ open: false, background: 'transparent', backdropFilter: 'none' })
    watch.stop()
  })

  it('should say nothing again while the overlay stays as it was', async () => {
    const told: unknown[] = []
    const watch = new OverlayWatch(document, (overlay) => told.push(overlay))
    const overlay = document.createElement('div')
    overlay.dataset.studioOverlay = ''
    document.body.append(overlay)
    await nextFrame()
    overlay.append(document.createElement('span'))
    await nextFrame()
    expect(told).toHaveLength(1)
    watch.stop()
  })

  it('should close the top dialog by Escape when Studio says it was dismissed', () => {
    const watch = new OverlayWatch(document, () => undefined)
    const dialog = document.createElement('section')
    dialog.className = 'chakra-modal__content'
    document.body.append(dialog)
    const keys: string[] = []
    dialog.addEventListener('keydown', (event) => keys.push(event.key))

    watch.dismiss()

    expect(keys).toEqual(['Escape'])
    watch.stop()
  })
})
