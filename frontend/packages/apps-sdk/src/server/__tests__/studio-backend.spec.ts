import { StudioBackend } from '../studio-backend'
import { StudioError } from '../../protocol/studio-error'
import { FakeStudio } from './fake-studio'

const ENTRY = { key: 'visits', value: 3, size: 1, updated_at: '2026-12-19T00:00:00Z' }

describe('StudioBackend', () => {
  let studio: FakeStudio
  let backend: StudioBackend

  beforeEach(async () => {
    studio = new FakeStudio({
      'GET /api/apps/backend/storage/visits': { status: 200, body: ENTRY },
      'PUT /api/apps/backend/storage/visits': { status: 200, body: ENTRY },
      'GET /api/apps/backend/storage/?prefix=v': (url) => ({
        status: 200,
        body: { count: 2, next: `${url}/api/apps/backend/storage/?prefix=v&page=2`, results: [ENTRY] },
      }),
      'GET /api/apps/backend/storage/?prefix=v&page=2': {
        status: 200,
        body: { count: 2, next: null, results: [ENTRY] },
      },
      'GET /api/apps/2026-12/tickets/?status=todo': {
        status: 403,
        body: { detail: 'The app was not granted tickets:read.' },
      },
      'POST /api/apps/2026-12/ai/messages/': {
        status: 200,
        body: { text: 'Hi', stop_reason: 'end_turn', input_tokens: 5, output_tokens: 1 },
      },
    })
    backend = new StudioBackend(await studio.start(), '2026-12', 'b1-secret')
  })

  afterEach(() => studio.stop())

  it('should read and keep storage as the app’s backend', async () => {
    await expect(backend.storage.get('visits')).resolves.toBe(3)
    await backend.storage.set('visits', 4)

    expect(studio.seen[1]).toMatchObject({ method: 'PUT', authorization: 'AppBackend b1-secret', body: { value: 4 } })
  })

  it('should give undefined for a key it does not keep', async () => {
    await expect(backend.storage.get('missing')).resolves.toBeUndefined()
  })

  it('should list every page of entries', async () => {
    await expect(backend.storage.list('v')).resolves.toHaveLength(2)
  })

  it('should call the dated API as the person, and throw Studio’s reason', async () => {
    const asked = backend.asPerson('person-token').getTickets({ status: 'todo' })

    await expect(asked).rejects.toBeInstanceOf(StudioError)
    await expect(asked).rejects.toThrow('The app was not granted tickets:read.')
    expect(studio.seen[0]).toMatchObject({
      authorization: 'AppToken person-token',
      path: '/api/apps/2026-12/tickets/?status=todo',
    })
  })

  it('should ask Studio’s model as the person', async () => {
    const answer = await backend.asPerson('person-token').ai({ messages: [{ role: 'user', content: 'Hello' }] })

    expect(answer.text).toBe('Hi')
    expect(studio.seen[0]?.body).toEqual({ messages: [{ role: 'user', content: 'Hello' }] })
  })

  it('should refuse to start without the environment Studio gives', () => {
    expect(() => StudioBackend.fromEnv('2026-12', {})).toThrow('STUDIO_URL')
  })
})
