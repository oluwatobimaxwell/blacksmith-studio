import { loadPickScript } from '../load-pick-script'

/** A page with only what loading a script touches. */
function pageWith(scripts: string[] = []) {
  const added: { src: string; async: boolean }[] = []
  const page = {
    querySelector: (selector: string) => (scripts.some((src) => selector.includes(src)) ? {} : null),
    createElement: () => ({ src: '', async: false }),
    head: { append: (script: { src: string; async: boolean }) => added.push(script) },
  }
  return { page: page as unknown as Document, added }
}

describe('loadPickScript', () => {
  it("should load Studio's pick script once where Studio offers it", () => {
    const { page, added } = pageWith()

    loadPickScript(page, 'https://studio.test/snip.js')

    expect(added).toEqual([{ src: 'https://studio.test/snip.js', async: true }])
  })

  it('should load nothing where Studio offers none, or the script is already there', () => {
    const none = pageWith()
    loadPickScript(none.page, undefined)
    const there = pageWith(['https://studio.test/snip.js'])
    loadPickScript(there.page, 'https://studio.test/snip.js')

    expect(none.added).toEqual([])
    expect(there.added).toEqual([])
  })
})
