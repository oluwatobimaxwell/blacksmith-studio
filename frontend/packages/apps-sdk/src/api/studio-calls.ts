import type { Operations } from './generated/latest.js'

/** A part of a call's data the schema gives, or nothing where it gives none. */
type Given<T> = [NonNullable<T>] extends [never] ? object : NonNullable<T>

/** One object type in place of an intersection, so an editor shows its fields. */
type Flat<T> = { [Key in keyof T]: T[Key] }

/** What a call takes, in one object: its path's parameters, its query and its body together, as in
 *  `getTicket({ id })` or `updateTicket({ id, title })`. */
export type CallArgs<D extends { body?: unknown; path?: unknown; query?: unknown }> = Flat<
  Given<D['path']> & Given<D['query']> & Given<D['body']>
>

/** The arguments of a call, left out where nothing in them is needed. */
export type ArgsOf<D extends { body?: unknown; path?: unknown; query?: unknown }> =
  object extends CallArgs<D> ? [args?: CallArgs<D>] : [args: CallArgs<D>]

export type OperationName = keyof Operations

/** Studio's app API, one typed method a call: `getTickets`, `createTicket`, `updateTicket` and the rest. */
export type StudioCalls = {
  [Name in OperationName]: (...args: ArgsOf<Operations[Name]['data']>) => Promise<Operations[Name]['response']>
}
