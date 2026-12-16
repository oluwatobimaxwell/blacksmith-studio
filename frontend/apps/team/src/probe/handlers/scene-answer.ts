import { HttpResponse } from 'msw'

/** What a request a scene answers gets back: what the scene made of it, or a refusal outside a scene. */
export function sceneAnswer(made: unknown) {
  return made
    ? HttpResponse.json(made, { status: 201 })
    : HttpResponse.json({ detail: 'Not in a scene.' }, { status: 400 })
}
