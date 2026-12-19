import { type FSWatcher, watch } from 'node:fs'
import { sep } from 'node:path'
import { AppFiles } from '../../project/app-files.js'
import { type AppChange, appChanges } from './app-changes.js'

/** How long a burst of saves is gathered for, as an editor writes a file in several steps. */
const SETTLE_MS = 150

/** The app's folder, watched: each burst of changes, once it settles, is said once with what it calls for. */
export class AppWatcher {
  private watcher: FSWatcher | null = null
  private changed = new Set<string>()
  private timer: ReturnType<typeof setTimeout> | null = null
  private files: string[] = []

  constructor(
    private readonly dir: string,
    private readonly changes: (what: Set<AppChange>) => void,
  ) {}

  async start(): Promise<void> {
    this.files = await new AppFiles().list(this.dir)
    this.watcher = watch(this.dir, { recursive: true }, (_event, name) => {
      if (!name) return
      this.changed.add(String(name).split(sep).join('/'))
      if (this.timer) clearTimeout(this.timer)
      this.timer = setTimeout(() => void this.settled(), SETTLE_MS)
    })
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer)
    this.watcher?.close()
  }

  private async settled(): Promise<void> {
    const paths = [...this.changed]
    this.changed.clear()
    const files = await new AppFiles().list(this.dir).catch(() => this.files)
    const listChanged = files.join('\n') !== this.files.join('\n')
    this.files = files
    const what = appChanges(paths, listChanged)
    if (what.size > 0) this.changes(what)
  }
}
