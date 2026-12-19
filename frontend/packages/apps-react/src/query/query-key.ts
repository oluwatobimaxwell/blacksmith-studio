import { OPERATIONS, type OperationName } from '@blacksmith/apps-sdk/api'

/** What a call's answer is kept under: its resource first ("tickets"), so a change to the resource reads every
 *  answer about it again; then the call and its arguments. */
export class QueryKey {
  static of(name: OperationName, args: unknown): readonly unknown[] {
    return [QueryKey.resourceOf(name), name, args ?? {}]
  }

  /** "tickets" for every call under `tickets/`. */
  static resourceOf(name: OperationName): string {
    return OPERATIONS[name].path.split('/')[0] ?? ''
  }
}
