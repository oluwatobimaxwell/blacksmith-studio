import { JOBS } from './jobs'

declare global {
  interface Window {
    renderer: { jobs: string[]; run: (name: string, input: unknown) => Promise<unknown> }
  }
}

window.renderer = {
  jobs: Object.keys(JOBS),
  run: (name, input) => JOBS[name]!(input as never),
}
