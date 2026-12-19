import { PageScripts } from '../bundle/page-scripts.js'

describe('PageScripts', () => {
  const page = `<script type="module" src="app.ts"></script>
    <script src='legacy.js'></script>
    <script src="https://cdn.example.com/x.js"></script>
    <script>inline()</script>`

  it('should find the scripts a page loads from the bundle, and not links elsewhere', () => {
    expect(PageScripts.of(page)).toEqual([
      { src: 'app.ts', isModule: true },
      { src: 'legacy.js', isModule: false },
    ])
  })

  it('should point TypeScript scripts at the JavaScript they are bundled into', () => {
    expect(PageScripts.pointedAtJs(page)).toContain('src="app.js"')
    expect(PageScripts.pointedAtJs(page)).toContain("src='legacy.js'")
  })
})
