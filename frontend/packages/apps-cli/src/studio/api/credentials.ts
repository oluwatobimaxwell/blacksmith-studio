import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { envSignIn } from './env-sign-in.js'

export interface Workspace {
  id: string
  name: string
}

export interface SavedSignIn {
  server: string
  key: string
  workspace: Workspace
}

/** Where the CLI keeps its key between runs: a file only its owner can read. A sign-in in the environment is used
 *  first. */
export class Credentials {
  constructor(private readonly path = Credentials.defaultPath()) {}

  static defaultPath(): string {
    const config = process.env.XDG_CONFIG_HOME || join(homedir(), '.config')
    return join(config, 'blacksmith-apps', 'credentials.json')
  }

  async load(): Promise<SavedSignIn | null> {
    const fromEnv = envSignIn()
    if (fromEnv) return fromEnv
    try {
      return JSON.parse(await readFile(this.path, 'utf8')) as SavedSignIn
    } catch {
      return null
    }
  }

  async save(signIn: SavedSignIn): Promise<void> {
    await mkdir(dirname(this.path), { recursive: true, mode: 0o700 })
    await writeFile(this.path, JSON.stringify(signIn, null, 2), { mode: 0o600 })
  }

  async clear(): Promise<void> {
    await rm(this.path, { force: true })
  }
}
