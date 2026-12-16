import type { RendererJob } from '../job'
import { canvasBuild } from './canvas/canvas-build'
import { canvasRender } from './canvas/canvas-render'

/** Every job the renderer runs, by the name the backend calls it by. A new job is a folder here and a line below. */
export const JOBS: Record<string, RendererJob> = {
  'canvas.build': canvasBuild as RendererJob,
  'canvas.render': canvasRender as RendererJob,
}
