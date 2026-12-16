import { afterAll, beforeAll } from 'vitest'

/**
 * A 2D context that answers `measureText`, for the length of one spec
 * file. The diff viewer sizes its gutter on a canvas, which jsdom does
 * not draw; other code relies on jsdom's `getContext` answering null,
 * so this is scoped rather than global.
 */
export function stubCanvasText() {
  const original = HTMLCanvasElement.prototype.getContext
  beforeAll(() => {
    HTMLCanvasElement.prototype.getContext = (() => ({
      font: '',
      measureText: (text: string) => ({ width: text.length * 7 }),
    })) as unknown as HTMLCanvasElement['getContext']
  })
  afterAll(() => {
    HTMLCanvasElement.prototype.getContext = original
  })
}
