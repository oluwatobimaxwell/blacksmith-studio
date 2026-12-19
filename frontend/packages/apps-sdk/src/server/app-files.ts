import { StudioClient } from './studio-client.js'

export interface AppFile {
  id: string
  name: string
  content_type: string
  size: number
  state: string
  created_at: string
}

interface FileLink {
  file: AppFile
  url: string
}

/** The installation's files, kept in Studio's bucket: Studio signs a link for each put or read, and the bytes go
 *  straight to the bucket. */
export class AppFiles {
  constructor(private readonly client: StudioClient) {}

  /** Keeps `data` as a new file, and gives it once the bucket has it. */
  async put(name: string, contentType: string, data: string | Uint8Array): Promise<AppFile> {
    // A copy, so its buffer is a plain ArrayBuffer, which is what `fetch` takes as a body.
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data)
    const granted = await this.client.call<FileLink>('POST', 'files/', {
      name,
      content_type: contentType,
      size: bytes.byteLength,
    })
    const put = await fetch(granted.url, { method: 'PUT', headers: { 'Content-Type': contentType }, body: bytes })
    if (!put.ok) throw new Error(`The bucket refused the file (${put.status}).`)
    return this.client.call<AppFile>('POST', `files/${granted.file.id}/confirm/`)
  }

  /** A signed link to read a file, good for a few minutes. */
  async link(id: string): Promise<string> {
    return (await this.client.call<FileLink>('GET', `files/${id}/`)).url
  }

  async read(id: string): Promise<Uint8Array> {
    const answer = await fetch(await this.link(id))
    if (!answer.ok) throw new Error(`The bucket refused the file (${answer.status}).`)
    return new Uint8Array(await answer.arrayBuffer())
  }

  list() {
    return this.client.all<AppFile>('files/')
  }

  async delete(id: string) {
    await this.client.call('DELETE', `files/${id}/`)
  }
}
