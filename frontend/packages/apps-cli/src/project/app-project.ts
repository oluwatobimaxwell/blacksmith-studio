import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { CliError } from '../core/cli-error.js'
import { ServerBundler } from './server-bundler.js'

export interface Manifest {
  id: string
  version: string
  name?: string
  server?: { runtime?: string; entry?: string }
  [field: string]: unknown
}

/** An app's folder: its `manifest.json` at the top, its screens in `ui/`, its backend in `server/`. */
export class AppProject {
  private constructor(
    readonly dir: string,
    readonly manifest: Manifest,
  ) {}

  static async open(dir = '.'): Promise<AppProject> {
    const root = resolve(dir)
    let raw: string
    try {
      raw = await readFile(join(root, 'manifest.json'), 'utf8')
    } catch {
      throw new CliError(`No manifest.json in ${root}. Run this in your app's folder, or make one with \`init\`.`)
    }
    let manifest: Manifest
    try {
      manifest = JSON.parse(raw) as Manifest
    } catch {
      throw new CliError('manifest.json is not valid JSON.')
    }
    if (typeof manifest.id !== 'string' || typeof manifest.version !== 'string') {
      throw new CliError('manifest.json needs an "id" and a "version".')
    }
    return new AppProject(root, manifest)
  }

  get label(): string {
    return `${this.manifest.name ?? this.manifest.id} ${this.manifest.version}`
  }

  get serverEntry(): string | undefined {
    return this.manifest.server?.entry
  }

  /** The manifest as the app's bundle carries it: its backend's entry pointed at the `.js` it is bundled into. */
  bundledManifest(): Manifest {
    const manifest = structuredClone(this.manifest)
    const entry = this.serverEntry
    if (entry) manifest.server = { ...manifest.server, entry: ServerBundler.outputOf(entry) }
    return manifest
  }

  /** The Markdown files its skills name, as the manifest gives them. */
  get skillFiles(): string[] {
    const skills = (this.manifest.adds as { skills?: unknown } | undefined)?.skills
    if (!Array.isArray(skills)) return []
    return skills.flatMap((skill) => (typeof skill?.file === 'string' ? [skill.file as string] : []))
  }
}
