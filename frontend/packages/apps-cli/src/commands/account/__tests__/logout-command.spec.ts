import { Credentials } from '../../../studio/api/credentials.js'
import { Output } from '../../../core/output.js'
import { LogoutCommand } from '../logout-command.js'

describe('LogoutCommand', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('should leave a sign-in Studio gave in the environment alone', async () => {
    vi.stubEnv('BLACKSMITH_STUDIO_URL', 'http://backend:8000')
    vi.stubEnv('BLACKSMITH_APPS_KEY', 'bsk_1')
    vi.stubEnv('BLACKSMITH_APPS_WORKSPACE_ID', 'w1')
    vi.stubEnv('BLACKSMITH_APPS_WORKSPACE_NAME', 'Acme')
    const fetching = vi.spyOn(globalThis, 'fetch')
    const credentials = new Credentials('/nowhere/credentials.json')
    const cleared = vi.spyOn(credentials, 'clear')
    const lines: string[] = []

    await new LogoutCommand(credentials, new Output((line) => lines.push(line))).run()

    expect(fetching).not.toHaveBeenCalled()
    expect(cleared).not.toHaveBeenCalled()
    expect(lines[0]).toContain('nothing to sign out of')
  })
})
