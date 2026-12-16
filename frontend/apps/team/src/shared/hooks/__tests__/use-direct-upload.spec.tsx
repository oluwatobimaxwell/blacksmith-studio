import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, BaseProviders, renderHook, waitFor } from '@blacksmith/test-utils'
import { http, HttpResponse } from 'msw'
import { server } from '@/__tests__/mocks/server'
import { putFile } from '@blacksmith/common/utils'
import { useDirectUpload } from '@blacksmith/common/hooks'

vi.mock('@blacksmith/common/utils', async (actual) => ({
  ...(await actual<typeof import('@blacksmith/common/utils')>()),
  putFile: vi.fn(),
  UPLOAD_CANCELLED: 'AbortError',
}))

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const png = (name = 'broken.png') => new File(['x'], name, { type: 'image/png' })

function grants() {
  const asked: Record<string, unknown>[] = []
  server.use(
    http.post(`${API}/api/uploads/`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      asked.push(body)
      if (body.name === 'huge.png')
        return HttpResponse.json({ detail: 'huge.png is larger than 25 MB.' }, { status: 400 })
      return HttpResponse.json(
        {
          upload_id: `up-${body.name}`,
          put_url: `https://bucket.test/${body.name}`,
          headers: { 'Content-Type': 'image/png' },
          expires_at: '',
        },
        { status: 201 },
      )
    }),
  )
  return asked
}

const upload = () =>
  renderHook(() => useDirectUpload({ purpose: 'qa_evidence', ownerId: 'case-1' }), { wrapper: BaseProviders })

describe('useDirectUpload', () => {
  beforeEach(() => {
    vi.mocked(putFile).mockReset().mockResolvedValue(undefined)
  })

  it('should put each file in the bucket and hand back its upload', async () => {
    const asked = grants()
    const { result } = upload()

    act(() => result.current.add([png('a.png'), png('b.png')]))

    await waitFor(() => expect(result.current.uploadIds).toEqual(['up-a.png', 'up-b.png']))
    expect(asked[0]).toMatchObject({
      purpose: 'qa_evidence',
      owner_id: 'case-1',
      name: 'a.png',
      content_type: 'image/png',
      size: 1,
    })
    expect(vi.mocked(putFile).mock.calls[0]?.[0]).toBe('https://bucket.test/a.png')
    expect(result.current.isUploading).toBe(false)
  })

  it('should say why the server refused a file, and keep the others', async () => {
    grants()
    const { result } = upload()

    act(() => result.current.add([png('huge.png'), png('fine.png')]))

    await waitFor(() => expect(result.current.hasFailed).toBe(true))
    await waitFor(() => expect(result.current.uploadIds).toEqual(['up-fine.png']))
    expect(result.current.items[0]?.error).toBe('huge.png is larger than 25 MB.')
  })

  it('should try a failed file again', async () => {
    grants()
    vi.mocked(putFile).mockRejectedValueOnce(new Error('The file could not be uploaded. Try it again.'))
    const { result } = upload()
    act(() => result.current.add([png()]))
    await waitFor(() => expect(result.current.hasFailed).toBe(true))

    act(() => result.current.retry(result.current.items[0]!.key))

    await waitFor(() => expect(result.current.uploadIds).toEqual(['up-broken.png']))
  })

  it('should stop a file that is taken out while it goes', async () => {
    grants()
    let signal: AbortSignal | undefined
    vi.mocked(putFile).mockImplementation((_url, _file, options) => {
      signal = options.signal
      return new Promise(() => {})
    })
    const { result } = upload()
    act(() => result.current.add([png()]))
    await waitFor(() => expect(signal).toBeDefined())

    act(() => result.current.remove(result.current.items[0]!.key))

    expect(signal?.aborted).toBe(true)
    expect(result.current.items).toEqual([])
  })
})
