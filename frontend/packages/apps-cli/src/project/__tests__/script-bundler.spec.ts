import { rm } from 'node:fs/promises'
import { appFolder } from '../../__tests__/app-folder.js'
import { ScriptBundler } from '../script-bundler.js'

describe('ScriptBundler', () => {
  let dir: string

  afterEach(async () => rm(dir, { recursive: true, force: true }))

  it("should put a stylesheet's rules on the page and leave urls to other kinds of file as written", async () => {
    dir = await appFolder({
      'ui/app.ts': "import './look.css'",
      'ui/look.css': 'body { color: red; cursor: url(hand.cur), auto }',
    })

    const code = await new ScriptBundler(dir).bundle('ui/app.ts', 'browser-module')

    expect(code).toContain('color:red')
    expect(code).toContain('hand.cur')
  })

  it("should give a CSS module's class names", async () => {
    dir = await appFolder({
      'ui/app.ts': "import styles from './card.module.css'\nconsole.log(styles.card)",
      'ui/card.module.css': '.card { padding: 4px }',
    })

    const code = await new ScriptBundler(dir).bundle('ui/app.ts', 'browser-module')

    const name = code.match(/\{card:"([^"]+)"\}/)?.[1]
    expect(name).toBeTruthy()
    expect(code).toContain(`.${name}{padding:4px}`)
  })
})
