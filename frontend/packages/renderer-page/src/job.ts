/** One thing the renderer does in its page: data in, a JSON answer out. Its input's `files`, when it has them, are
 *  links the server has already read into data URLs. */
export type RendererJob = (input: never) => Promise<unknown>
