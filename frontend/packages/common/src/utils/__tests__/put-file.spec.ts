import { afterEach, describe, expect, it, vi } from 'vitest'
import { putFile, UPLOAD_CANCELLED } from '../put-file'

class FakeRequest {
  static last: FakeRequest
  method = ''
  url = ''
  headers: Record<string, string> = {}
  body: unknown = null
  status = 0
  upload: { onprogress: ((event: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = {
    onprogress: null,
  }
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  onabort: (() => void) | null = null

  constructor() {
    FakeRequest.last = this
  }
  open(method: string, url: string) {
    this.method = method
    this.url = url
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value
  }
  send(body: unknown) {
    this.body = body
  }
  abort() {
    this.onabort?.()
  }
}

const file = new Blob(['evidence'], { type: 'image/png' })

function put(options: Partial<Parameters<typeof putFile>[2]> = {}) {
  vi.stubGlobal('XMLHttpRequest', FakeRequest)
  return putFile('https://bucket.test/k?signed', file, { headers: { 'Content-Type': 'image/png' }, ...options })
}

describe('putFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('should PUT the file with the signed headers', async () => {
    const done = put()
    FakeRequest.last.status = 200
    FakeRequest.last.onload?.()

    await expect(done).resolves.toBeUndefined()
    expect([FakeRequest.last.method, FakeRequest.last.url, FakeRequest.last.body]).toEqual([
      'PUT',
      'https://bucket.test/k?signed',
      file,
    ])
    expect(FakeRequest.last.headers).toEqual({ 'Content-Type': 'image/png' })
  })

  it('should report how much has gone', () => {
    const onProgress = vi.fn()
    void put({ onProgress })

    FakeRequest.last.upload.onprogress?.({ lengthComputable: true, loaded: 25, total: 100 })

    expect(onProgress).toHaveBeenCalledWith(0.25)
  })

  it('should fail when the bucket refuses it', async () => {
    const done = put()
    FakeRequest.last.status = 403
    FakeRequest.last.onload?.()

    await expect(done).rejects.toThrow('The file could not be uploaded. Try it again.')
  })

  it('should stop when it is cancelled, and say so', async () => {
    const controller = new AbortController()
    const done = put({ signal: controller.signal })

    controller.abort()

    await expect(done).rejects.toMatchObject({ name: UPLOAD_CANCELLED })
  })
})
