export interface SetupStep {
  title: string
  /** Why this step, in one line. Skipped where the command says it. */
  detail?: string
  commands: string
  /** Where it ends up, when it ends up somewhere. Plural because
   *  `blacksmith dev` on a fullstack project serves two: the app and
   *  the API behind it, and naming only one leaves somebody guessing
   *  where the other went. */
  urls?: string[]
}

/** One way of getting the project running, start to finish. */
export interface SetupRoute {
  id: 'cli' | 'manual'
  label: string
  steps: SetupStep[]
}

export type ProjectType = 'fullstack' | 'backend' | 'frontend'

/** What the API half is written in. The CLI writes each of them and
 *  serves the same HTTP API whichever it is, so everything downstream
 *  of the repository is identical and everything inside it is not. */
export type BackendFramework = 'django' | 'express' | 'fastapi' | 'spring'

/** Every backend the CLI writes, as `blacksmith.config.json` names it. */
export const BACKEND_FRAMEWORKS: readonly BackendFramework[] = ['django', 'express', 'fastapi', 'spring']

/** What the screens are written in. React until 0.1.24, React or Vue
 *  since; a config that does not say is React. */
export type FrontendFramework = 'react' | 'vue'

/** Every frontend the CLI writes, as `blacksmith.config.json` names it. */
export const FRONTEND_FRAMEWORKS: readonly FrontendFramework[] = ['react', 'vue']

export interface ScaffoldConfig {
  type?: string
  backend?: { port?: number; framework?: string }
  frontend?: { port?: number; framework?: string }
}

/** The config with its gaps filled, so neither route has to repeat
 *  the defaulting. */
export interface ProjectShape {
  type: ProjectType
  backend: BackendFramework
  frontend: FrontendFramework
  backendPort: number
  frontendPort: number
}

/** One half of what this project is written in, named the way the
 *  README in their own repository names it. */
export interface StackHalf {
  /** Which half: `Backend` or `Frontend`. */
  role: 'Backend' | 'Frontend'
  /** The CLI's own word for it, which is what `FrameworkMark` keys
   *  its logo off. */
  value: BackendFramework | FrontendFramework
  /** The framework itself: `Django`, `Express`, `FastAPI`, `Spring Boot`, `React`, `Vue 3`. */
  name: string
  /** What comes with it, in one line. */
  detail: string
}

/** Which machine the install commands are for. */
export type Platform = 'mac' | 'windows' | 'linux'

/** A language runtime this project cannot start without.
 *
 *  Not a step: none of it runs inside the repository, and somebody
 *  who already has both should read the block and walk past it. So
 *  it carries what is needed, how to find out whether it is already
 *  there, and how to get it when it is not. */
export interface Requirement {
  id: 'node' | 'python' | 'java'
  /** `Node`, `Python`, `Java`. */
  name: string
  /** The floor, as a phrase: `20 or newer`. */
  version: string
  /** Why this project in particular needs it. */
  why: string
  /** What to type to find out whether it is already installed. */
  check: string
  /** The one-liner, per machine. */
  install: Record<Platform, string>
  /** Where to get it when the one-liner is not their setup. */
  url: string
}
