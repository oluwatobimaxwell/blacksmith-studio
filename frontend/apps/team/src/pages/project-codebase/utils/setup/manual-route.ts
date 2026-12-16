import { FASTAPI_INSTALL } from './fastapi-install'
import type { ProjectShape, SetupRoute, SetupStep } from './types'

/**
 * The long way, for somebody who would rather not install anything
 * globally.
 *
 * Worth keeping beside the CLI rather than replaced by it: the CLI is
 * a global npm package, and plenty of people will not add one to
 * their machine to read a project. These are the same commands it
 * runs, written out.
 *
 * Where they run is the part that has to be right. A fullstack
 * project keeps the backend in `backend/` and React in `frontend/`; a
 * backend-only project has its own root and a frontend-only project
 * has `package.json` at its root. Sending somebody into a folder that
 * is not there is how instructions lose their credibility on the
 * first command — and so is handing a Prisma project a `manage.py`.
 */
export function manualRoute(clone: SetupStep, shape: ProjectShape): SetupRoute {
  const steps = [clone]

  if (shape.type !== 'frontend') {
    steps.push(backendStep(shape))
  }
  if (shape.type !== 'backend') {
    steps.push(frontendStep(shape))
  }

  return { id: 'manual', label: 'By hand', steps }
}

function backendStep(shape: ProjectShape): SetupStep {
  const enter = shape.type === 'fullstack' ? ['cd backend'] : []
  const url = `http://localhost:${shape.backendPort}`

  if (shape.backend === 'express') {
    return {
      title: 'Run the backend',
      detail:
        'Prisma generates its client from the schema, then applies the ' + 'migrations, before the server will start.',
      commands: [...enter, 'npm install', 'npx prisma generate', 'npx prisma migrate deploy', 'npm run dev'].join('\n'),
      urls: [url],
    }
  }

  if (shape.backend === 'fastapi') {
    return {
      title: 'Run the backend',
      detail:
        'The virtual environment keeps this project’s packages out of ' +
        'the rest of your machine. Alembic makes the tables before the ' +
        'server starts.',
      commands: [...enter, ...FASTAPI_INSTALL, `uvicorn app.main:app --reload --port ${shape.backendPort}`].join('\n'),
      urls: [url],
    }
  }

  if (shape.backend === 'spring') {
    return {
      title: 'Run the backend',
      detail:
        'The Gradle wrapper downloads Gradle and the dependencies on its ' +
        'first run, which takes a few minutes. Flyway migrates the ' +
        'database as the server starts. Copy `.env.example` to `.env` ' +
        'first: the server will not start without its secret key.',
      commands: [...enter, 'cp .env.example .env', `SERVER_PORT=${shape.backendPort} ./gradlew bootRun`].join('\n'),
      urls: [url],
    }
  }

  return {
    title: 'Run the backend',
    detail: 'The virtual environment keeps this project’s packages out of ' + 'the rest of your machine.',
    commands: [
      ...enter,
      'python -m venv venv',
      'source venv/bin/activate',
      'pip install -r requirements.txt',
      'python manage.py migrate',
      'python manage.py runserver',
    ].join('\n'),
    urls: [url],
  }
}

function frontendStep(shape: ProjectShape): SetupStep {
  const enter = shape.type === 'fullstack' ? ['cd frontend'] : []

  return {
    title: 'Run the frontend',
    detail: shape.type === 'fullstack' ? 'In a second terminal, with the backend still running.' : undefined,
    commands: [...enter, 'npm install', 'npm run dev'].join('\n'),
    urls: [`http://localhost:${shape.frontendPort}`],
  }
}
