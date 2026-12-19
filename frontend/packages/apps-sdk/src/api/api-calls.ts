import { ApiPath } from './api-path.js'
import { OPERATIONS } from './generated/latest.js'
import type { OperationSpec } from './operation-spec.js'
import type { StudioCalls } from './studio-calls.js'
import type { StudioTransport } from './studio-transport.js'

/** Studio's app API as typed methods, each made over `send`. */
export class ApiCalls {
  static of(send: StudioTransport): StudioCalls {
    const operations: Record<string, OperationSpec> = OPERATIONS
    return Object.fromEntries(
      Object.entries(operations).map(([name, spec]) => [
        name,
        (args: Record<string, unknown> = {}) => send(spec.method, ApiPath.of(spec, args), ApiPath.bodyOf(spec, args)),
      ]),
    ) as unknown as StudioCalls
  }
}
