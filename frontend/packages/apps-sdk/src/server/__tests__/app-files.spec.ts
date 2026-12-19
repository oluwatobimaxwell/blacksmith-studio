import { StudioBackend } from '../studio-backend'
import { FakeStudio } from './fake-studio'

const FILE = { id: 'f1', name: 'a.txt', content_type: 'text/plain', size: 5, state: 'pending', created_at: '' }

describe('AppFiles', () => {
  it('should put a file through the link Studio signs, then confirm it', async () => {
    const bucket = new FakeStudio({ 'PUT /bucket/f1': { status: 200 } })
    const studio = new FakeStudio({
      'POST /api/apps/backend/files/': () => ({ status: 201, body: { file: FILE, url: `${bucket.url}/bucket/f1` } }),
      'POST /api/apps/backend/files/f1/confirm/': { status: 200, body: { ...FILE, state: 'ready' } },
    })
    await bucket.start()
    const backend = new StudioBackend(await studio.start(), '2026-12', 'b1-secret')

    const kept = await backend.files.put('a.txt', 'text/plain', 'hello')

    expect(kept.state).toBe('ready')
    expect(studio.seen[0]?.body).toEqual({ name: 'a.txt', content_type: 'text/plain', size: 5 })
    expect(bucket.seen[0]?.method).toBe('PUT')
    await Promise.all([bucket.stop(), studio.stop()])
  })
})
