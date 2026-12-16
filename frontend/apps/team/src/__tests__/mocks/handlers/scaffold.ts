import { http, HttpResponse } from 'msw'

const API_URL = 'http://localhost:8000'

/** What the CLI can be asked to write, as the server serves it.
 *
 *  A default handler rather than a per-spec one because both stack
 *  pickers block on it: without this, every screen that asks what to
 *  write into a repository renders as a pair of skeletons. */
export const SCAFFOLD_STACKS = {
  project_types: [
    {
      value: 'fullstack',
      label: 'Backend and frontend',
      stack: 'Django · DRF · React · Vite',
      blurb: 'The whole product: an API and the screens that use it.',
      has_backend: true,
      has_frontend: true,
    },
    {
      value: 'backend',
      label: 'Backend only',
      stack: 'Django · DRF',
      blurb: 'The API and the data behind it. No screens.',
      has_backend: true,
      has_frontend: false,
    },
    {
      value: 'frontend',
      label: 'Frontend only',
      stack: 'React · Vite',
      blurb: 'The screens, against data you stub or fetch elsewhere.',
      has_backend: false,
      has_frontend: true,
    },
  ],
  backend_frameworks: [
    {
      value: 'django',
      label: 'Django',
      stack: 'Django · DRF',
      blurb: 'Python.',
    },
    {
      value: 'express',
      label: 'Express',
      stack: 'Express · Prisma',
      blurb: 'TypeScript.',
    },
  ],
  frontend_frameworks: [
    {
      value: 'react',
      label: 'React',
      stack: 'React · Vite',
      blurb: 'TypeScript.',
    },
    {
      value: 'vue',
      label: 'Vue 3',
      stack: 'Vue · Vite',
      blurb: 'Nuxt UI.',
    },
  ],
}

export const scaffoldHandlers = [http.get(`${API_URL}/api/scaffold/stacks/`, () => HttpResponse.json(SCAFFOLD_STACKS))]
