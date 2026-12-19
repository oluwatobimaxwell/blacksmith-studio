import type { RpcError } from '../protocol/rpc.js'

/** A bridge call Studio refused, with its reason. */
export class StudioRefused extends Error {
  readonly code: number

  constructor({ code, message }: RpcError) {
    super(message)
    this.name = 'StudioRefused'
    this.code = code
  }
}
