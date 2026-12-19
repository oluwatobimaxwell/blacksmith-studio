import { BrowserSignIn } from '../browser-sign-in.js'
import { StudioApi } from '../../api/studio-api.js'
import { FakeStudio } from '../../../__tests__/fake-studio.js'

const BEGUN = {
  device_code: 'device',
  user_code: 'BCDF-GHJK',
  verification_url: 'https://studio.test/developer/sign-in?code=BCDF-GHJK',
  expires_in: 600,
  interval: 5,
}
const WORKSPACE = { id: 'w1', name: 'Acme' }

describe('BrowserSignIn', () => {
  const signIn = (studio: FakeStudio, shown: string[] = []) =>
    new BrowserSignIn(
      new StudioApi('https://studio.test', '', studio.fetch),
      { show: (begun) => shown.push(begun.user_code) },
      async () => {},
    )

  it('should show the code, wait for approval and take the key', async () => {
    const studio = new FakeStudio()
      .answer('POST /apps/developer/sign-ins/', BEGUN, 201)
      .answer('POST /sign-ins/collect/', { state: 'pending', key: '', workspace: null })
      .answer('POST /sign-ins/collect/', { state: 'approved', key: 'bsk_1.x', workspace: WORKSPACE })
    const shown: string[] = []

    const saved = await signIn(studio, shown).run('ada-laptop')

    expect(shown).toEqual(['BCDF-GHJK'])
    expect(saved).toEqual({ server: 'https://studio.test', key: 'bsk_1.x', workspace: WORKSPACE })
    expect(studio.calls[0]?.body).toEqual({ name: 'ada-laptop' })
    expect(studio.calls.at(-1)?.body).toEqual({ device_code: 'device' })
  })

  it('should stop when the sign-in is denied', async () => {
    const studio = new FakeStudio()
      .answer('POST /apps/developer/sign-ins/', BEGUN, 201)
      .answer('POST /sign-ins/collect/', { state: 'denied', key: '', workspace: null })

    await expect(signIn(studio).run()).rejects.toThrow('The sign-in was denied in Studio.')
  })
})
