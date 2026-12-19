import type { HttpMethod } from '../protocol/http-method.js'

/** How one of Studio's app API calls is made, as the generator read it from the schema. */
export interface OperationSpec {
  method: HttpMethod
  /** Under the app's dated API, with `{name}` for each of `pathParams`. */
  path: string
  pathParams: readonly string[]
  query: readonly string[]
  body: boolean
}
