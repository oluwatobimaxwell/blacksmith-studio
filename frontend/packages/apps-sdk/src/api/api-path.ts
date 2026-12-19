import type { OperationSpec } from './operation-spec.js'

type Args = Record<string, unknown>

/** A call's arguments split as its operation takes them: into its path, its query string and its body. */
export class ApiPath {
  /** The path with its parameters filled in and its query given, as in "tickets/?status=todo". */
  static of(spec: OperationSpec, args: Args): string {
    const path = spec.path.replace(/\{(\w+)\}/g, (_match, name: string) => encodeURIComponent(String(args[name])))
    const query = new URLSearchParams()
    for (const name of spec.query) {
      const value = args[name]
      for (const each of Array.isArray(value) ? value : [value]) {
        if (each !== undefined && each !== null) query.append(name, String(each))
      }
    }
    const search = query.toString()
    return search ? `${path}?${search}` : path
  }

  /** What is left for the body, for a call that takes one. */
  static bodyOf(spec: OperationSpec, args: Args): Args | undefined {
    if (!spec.body) return undefined
    const taken = new Set([...spec.pathParams, ...spec.query])
    return Object.fromEntries(Object.entries(args).filter(([name]) => !taken.has(name)))
  }
}
