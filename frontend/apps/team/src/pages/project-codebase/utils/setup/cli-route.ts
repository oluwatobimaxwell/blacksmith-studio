import type { BackendFramework, ProjectShape, SetupRoute, SetupStep } from './types'

/** What `blacksmith setup` actually does, which is the one thing that
 *  varies. The Python backends need a virtual environment and pip,
 *  Express needs npm and a Prisma client, Spring Boot needs Gradle.
 *  Spring's tables come later: Flyway migrates when the server starts. */
const SETUP_DETAIL: Record<string, string> = {
  'fullstack:django':
    'Creates the Python virtual environment, installs both sets of ' + 'dependencies and runs the migrations.',
  'fullstack:express': 'Installs both sets of dependencies, generates the Prisma client ' + 'and runs the migrations.',
  'backend:django': 'Creates the Python virtual environment, installs the ' + 'dependencies and runs the migrations.',
  'backend:express': 'Installs the dependencies, generates the Prisma client and runs ' + 'the migrations.',
  'fullstack:fastapi':
    'Creates the Python virtual environment, installs both sets of ' + 'dependencies and runs the migrations.',
  'backend:fastapi': 'Creates the Python virtual environment, installs the ' + 'dependencies and runs the migrations.',
  'fullstack:spring':
    'Downloads Gradle and the Java dependencies, compiles the backend ' +
    'and installs the frontend’s. The first run takes a few minutes.',
  'backend:spring':
    'Downloads Gradle and the dependencies, and compiles the backend. ' + 'The first run takes a few minutes.',
  'frontend:django': 'Installs the dependencies.',
  'frontend:express': 'Installs the dependencies.',
  'frontend:fastapi': 'Installs the dependencies.',
  'frontend:spring': 'Installs the dependencies.',
}

const BACKEND_NAME: Record<BackendFramework, string> = {
  django: 'Django',
  express: 'Express',
  fastapi: 'FastAPI',
  spring: 'Spring Boot',
}

/** What, once changed, the client is regenerated from. */
const SYNC_TRIGGER: Record<BackendFramework, string> = {
  django: 'a serializer',
  express: 'a schema',
  fastapi: 'a Pydantic schema',
  spring: 'a Java class',
}

const SERVER_DETAIL: Record<BackendFramework, string> = {
  django: 'The Django development server.',
  express: 'The Express server, reloading on change.',
  fastapi: 'The FastAPI server, reloading on change.',
  spring: 'The Spring Boot server, restarting on change. Flyway migrates the database as it starts.',
}

/**
 * The short way: two commands, whatever the project is.
 *
 * Every project we scaffold is a Blacksmith CLI project, and this is
 * what the CLI is for. What varies is not the commands but what they
 * do, so that is what the detail lines carry.
 *
 * What has to be on the machine first used to be one of them, on the
 * line about installing the CLI. It is `runtimeRequirements` now,
 * above both routes: the long way needs Node just as much and never
 * said so, and "Needs Node 20 or newer and Python 3" is a footnote
 * where it wants to be a version, a check and a command.
 */
export function cliRoute(clone: SetupStep, shape: ProjectShape): SetupRoute {
  return {
    id: 'cli',
    label: 'With the CLI',
    steps: [
      clone,
      {
        title: 'Install the Blacksmith CLI',
        detail: 'Once per machine, not once per project.',
        commands: 'npm install -g blacksmith-cli',
      },
      {
        title: 'Set it up',
        detail: SETUP_DETAIL[`${shape.type}:${shape.backend}`],
        commands: 'blacksmith setup',
      },
      startStep(shape),
    ],
  }
}

function startStep(shape: ProjectShape): SetupStep {
  const app = `http://localhost:${shape.frontendPort}`
  const api = `http://localhost:${shape.backendPort}`
  const backend = BACKEND_NAME[shape.backend]

  if (shape.type === 'fullstack') {
    return {
      title: 'Start it',
      detail:
        `${backend} and Vite together, in one terminal, plus a watcher ` +
        'that regenerates the frontend’s API client whenever you ' +
        `change ${SYNC_TRIGGER[shape.backend]}.`,
      commands: 'blacksmith dev',
      // Both, because `dev` serves both. The app is first because it
      // is the one somebody opens.
      urls: [app, api],
    }
  }

  if (shape.type === 'backend') {
    return {
      title: 'Start it',
      detail: SERVER_DETAIL[shape.backend],
      commands: 'blacksmith dev',
      urls: [api],
    }
  }

  return {
    title: 'Start it',
    detail: 'Vite, with hot reload.',
    commands: 'blacksmith dev',
    urls: [app],
  }
}
