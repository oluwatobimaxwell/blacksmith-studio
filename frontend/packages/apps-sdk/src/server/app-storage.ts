import { StudioClient } from './studio-client.js'
import { StudioError } from '../protocol/studio-error.js'

export interface StorageEntry<T = unknown> {
  key: string
  value: T
  size: number
  updated_at: string
}

/** The installation's own key-value store in Studio: any JSON per key. */
export class AppStorage {
  constructor(private readonly client: StudioClient) {}

  /** The value kept under `key`, or undefined for none. */
  async get<T = unknown>(key: string): Promise<T | undefined> {
    try {
      return (await this.client.call<StorageEntry<T>>('GET', this.path(key))).value
    } catch (error) {
      if (error instanceof StudioError && error.status === 404) return undefined
      throw error
    }
  }

  async set(key: string, value: unknown) {
    await this.client.call('PUT', this.path(key), { value })
  }

  async delete(key: string) {
    await this.client.call('DELETE', this.path(key))
  }

  /** Every entry whose key starts with `prefix`, by key. */
  list<T = unknown>(prefix = '') {
    return this.client.all<StorageEntry<T>>(`storage/?prefix=${encodeURIComponent(prefix)}`)
  }

  private path(key: string) {
    return `storage/${encodeURIComponent(key)}`
  }
}
