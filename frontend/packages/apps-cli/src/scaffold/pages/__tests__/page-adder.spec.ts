import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ReactStarter } from '../../react-starter'
import { PageAdder } from '../page-adder'

describe('PageAdder', () => {
  let dir: string
  const read = (path: string) => readFile(join(dir, path), 'utf8')

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'pages-'))
    for (const [path, text] of Object.entries(ReactStarter.files('acme.roadmap', 'Roadmap'))) {
      await mkdir(join(dir, path, '..'), { recursive: true })
      await writeFile(join(dir, path), text)
    }
  })

  afterEach(() => rm(dir, { recursive: true, force: true }))

  it('should write the page and put its path and route in the router, at /<name> by default', async () => {
    const written = await new PageAdder(dir).add('ticket-notes')

    expect(written).toEqual(['ui/pages/ticket-notes/ticket-notes.tsx', 'ui/router/paths.ts', 'ui/router/routes.tsx'])
    expect(await read('ui/pages/ticket-notes/ticket-notes.tsx')).toContain('export function TicketNotesPage()')
    expect(await read('ui/router/paths.ts')).toContain("  TicketNotes = '/ticket-notes',\n  // blacksmith:path")
    expect(await read('ui/router/routes.tsx')).toContain(
      "(await import('../pages/ticket-notes/ticket-notes')).TicketNotesPage }),\n  },\n  // blacksmith:route",
    )
  })

  it('should read the parameters of a path with them, and say how to link there', async () => {
    await new PageAdder(dir).add('note', '/notes/:noteId')

    const page = await read('ui/pages/note/note.tsx')
    expect(page).toContain('const { noteId } = useParams()')
    expect(page).toContain('buildPath(Path.Note, { noteId })')
  })

  it('should refuse a page or path the app has, a bad name or path, and an app without its router', async () => {
    const adder = new PageAdder(dir)

    await expect(adder.add('ticket')).rejects.toThrow('has a ticket page already')
    await expect(adder.add('home', '/')).rejects.toThrow('has the path / already')
    await expect(adder.add('Notes')).rejects.toThrow("can't name a page")
    await expect(adder.add('notes', 'notes')).rejects.toThrow("can't be a page's path")
    await rm(join(dir, 'ui/router'), { recursive: true })
    await expect(adder.add('notes')).rejects.toThrow('works on React apps started with pages')
  })
})
