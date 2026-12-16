import type { BackendFramework, FrontendFramework, ProjectShape, StackHalf } from './types'

/**
 * What this project is written in, read off its own config.
 *
 * An apprentice on a guided build did not choose most of this and
 * never saw it installed — the repository was made for them and the
 * starter code was pushed into it while they watched a progress
 * panel. The file tree shows `apps/` or `prisma/` and expects them to
 * know what that means.
 *
 * Only the halves the project actually has. A backend-only project
 * has no React in it, and listing it would have somebody looking for
 * a `frontend/` folder that was never written.
 */
const BACKENDS: Record<BackendFramework, StackHalf> = {
  django: {
    role: 'Backend',
    value: 'django',
    name: 'Django',
    detail: 'REST Framework · SimpleJWT · OpenAPI schema',
  },
  express: {
    role: 'Backend',
    value: 'express',
    name: 'Express',
    detail: 'TypeScript · Prisma · Zod · JWT',
  },
  fastapi: {
    role: 'Backend',
    value: 'fastapi',
    name: 'FastAPI',
    detail: 'SQLAlchemy · Alembic · Pydantic · JWT · OpenAPI schema',
  },
  spring: {
    role: 'Backend',
    value: 'spring',
    name: 'Spring Boot',
    detail: 'Java · Spring Data JPA · Flyway · JWT · OpenAPI schema',
  },
}

const FRONTENDS: Record<FrontendFramework, StackHalf> = {
  react: {
    role: 'Frontend',
    value: 'react',
    name: 'React',
    detail: 'TypeScript · Vite · React Router · TanStack Query',
  },
  vue: {
    role: 'Frontend',
    value: 'vue',
    name: 'Vue 3',
    detail: 'TypeScript · Vite · Vue Router · Pinia · Nuxt UI · TanStack Query',
  },
}

export function projectStack(shape: ProjectShape): StackHalf[] {
  const halves: StackHalf[] = []
  if (shape.type !== 'frontend') halves.push(BACKENDS[shape.backend])
  if (shape.type !== 'backend') halves.push(FRONTENDS[shape.frontend])
  return halves
}
