import { type ChildProcess, spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AppProject } from '../../project/app-project.js'
import { ScriptBundler } from '../../project/script-bundler.js'
import { CliError } from '../../core/cli-error.js'
import type { Output } from '../../core/output.js'
import type { Fetch } from '../../studio/api/studio-api.js'
import { CallSigner } from './call-signer.js'
import { freePort } from './free-port.js'
import { TunnelAnswers } from '../tunnel/tunnel-answers.js'
import type { TunnelAnswer, TunnelRequest } from '../tunnel/tunnel-messages.js'

/** How long a request waits for a backend that is starting. */
const STARTING_MS = 5000
const RETRY_MS = 200

/** The app's backend on this machine: its entry bundled as an upload bundles it, run with what the SDK reads to
 *  reach Studio (`STUDIO_URL`, `STUDIO_APP_TOKEN`), the port to listen on (`PORT`) on this machine alone (`HOST`), and
 *  the key its calls are signed with (`STUDIO_CALL_KEY`), made for each start; and Studio's requests passed to it,
 *  signed. A bundle that fails is said, and the backend is down until the next save. */
export class LocalServer {
  private child: ChildProcess | null = null
  private port = 0
  private token = ''
  private signer?: CallSigner

  constructor(
    private readonly project: AppProject,
    private readonly studioUrl: string,
    private readonly out: Output,
    private readonly send: Fetch = fetch,
  ) {}

  get hasBackend(): boolean {
    return Boolean(this.project.serverEntry)
  }

  async start(token: string): Promise<void> {
    this.token = token
    this.stop()
    const entry = this.project.serverEntry
    if (!entry) return
    let code: string
    try {
      code = await new ScriptBundler(this.project.dir).bundle(entry, 'node')
    } catch (error) {
      this.out.line(error instanceof CliError ? error.message : String(error))
      return
    }
    const dir = join(tmpdir(), 'blacksmith-apps-dev', this.project.manifest.id)
    await mkdir(dir, { recursive: true })
    const file = join(dir, 'server.mjs')
    await writeFile(file, code)
    this.port = await freePort()
    this.signer = new CallSigner()
    this.child = spawn(process.execPath, [file], {
      cwd: this.project.dir,
      stdio: 'inherit',
      env: {
        ...process.env,
        PORT: String(this.port),
        HOST: '127.0.0.1',
        STUDIO_URL: this.studioUrl,
        STUDIO_APP_TOKEN: this.token,
        STUDIO_CALL_KEY: this.signer.key,
      },
    })
  }

  /** As after a save under `server/`: the same token, a fresh build. */
  restart(): Promise<void> {
    return this.start(this.token)
  }

  stop(): void {
    this.child?.kill()
    this.child = null
  }

  async forward(request: TunnelRequest): Promise<TunnelAnswer> {
    if (!this.hasBackend) return TunnelAnswers.text(404, 'This app has no backend.')
    if (!this.child || !this.signer) {
      return TunnelAnswers.text(502, "The app's backend is not running: see the terminal.")
    }
    const path = `/${request.path.replace(/^\/+/, '')}`
    const body = ['GET', 'HEAD'].includes(request.method) ? undefined : Buffer.from(request.body, 'base64')
    const headers = this.signer.headers(request.method, path, request.headers, body)
    const until = Date.now() + STARTING_MS
    for (;;) {
      try {
        const answer = await this.send(`http://127.0.0.1:${this.port}${path}`, {
          method: request.method,
          headers,
          body,
          redirect: 'manual',
        })
        const type = answer.headers.get('content-type') ?? 'application/octet-stream'
        return TunnelAnswers.bytes(answer.status, type, new Uint8Array(await answer.arrayBuffer()))
      } catch {
        if (Date.now() > until) return TunnelAnswers.text(502, "The app's backend did not answer: see the terminal.")
        await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
      }
    }
  }
}
