import type { Deployment } from '@blacksmith/api'

/** One stage of a deploy, as its build log writes it: the stage it moves to, and the lines it prints there. */
export interface LogStage {
  stage: Deployment['stage']
  service: string
  lines: string[]
}

/** A Ledger deploy's build log, stage by stage: the code fetched, each image built, the services started. */
export function deployStages(
  deployment: Pick<Deployment, 'branch' | 'commit_sha' | 'machine_name' | 'copies_staging_data'>,
): LogStage[] {
  const { branch, commit_sha: sha, machine_name: server } = deployment
  const copy: LogStage[] = deployment.copies_staging_data
    ? [
        {
          stage: 'copy',
          service: '',
          lines: [
            `Copying staging's database into ${branch}'s own`,
            'Copied 18 tables, 4,212 rows',
            "Copying staging's uploads: 61 files",
          ],
        },
      ]
    : []
  return [
    {
      stage: 'download',
      service: '',
      lines: [
        `Deploying ${branch} at ${sha} to ${server}`,
        `Fetching ledger-team/ledger@${sha}`,
        'Checked out 46 files',
      ],
    },
    {
      stage: 'build',
      service: 'api',
      lines: [
        '[api] #1 FROM python:3.12-slim',
        '[api] #2 COPY requirements/base.txt .',
        '[api] #3 RUN pip install -r requirements/base.txt   CACHED',
        '[api] #4 COPY backend/ .',
        '[api] #5 RUN python manage.py collectstatic --noinput',
        '[api] #5 162 static files copied',
        `[api] Built ghcr.io/ledger-team/ledger-api:${sha}`,
      ],
    },
    {
      stage: 'build',
      service: 'web',
      lines: [
        '[web] #1 FROM node:20-alpine AS build',
        '[web] #2 RUN npm ci   CACHED',
        '[web] #3 RUN npm run build',
        '[web] #3 vite v6.0.3 building for production...',
        '[web] #3 ✓ 812 modules transformed.',
        '[web] #3 dist/assets/index-4f1c2a.js  284.61 kB │ gzip: 89.02 kB',
        '[web] #4 FROM nginx:1.27-alpine',
        `[web] Built ghcr.io/ledger-team/ledger-web:${sha}`,
      ],
    },
    ...copy,
    {
      stage: 'start',
      service: '',
      lines: [
        '[api] Running migrations: no changes',
        ...(deployment.copies_staging_data
          ? ['[api] api.1 healthy', '[worker] worker.1 healthy', '[web] web.1 healthy']
          : [
              '[api] Replacing 3 replicas, one at a time',
              '[api] api.1 healthy · api.2 healthy · api.3 healthy',
              '[worker] worker.1 healthy · worker.2 healthy',
              '[web] web.1 healthy · web.2 healthy',
            ]),
        'All services healthy',
      ],
    },
  ]
}

/** The whole build log of a deploy that ran to its end. */
export function finishedLog(
  deployment: Pick<Deployment, 'branch' | 'commit_sha' | 'machine_name' | 'copies_staging_data'>,
): string {
  return deployStages(deployment)
    .flatMap((stage) => stage.lines)
    .join('\n')
}
