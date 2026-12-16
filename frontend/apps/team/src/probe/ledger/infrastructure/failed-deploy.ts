import type { DeploymentDetail } from '@blacksmith/api'
import { LEDGER_ENVIRONMENTS } from '../environments'
import { deployStages } from './deploy-log'

/** LDG-106's environment, whose newest deploy fails. */
export const FAILED_ENVIRONMENT = LEDGER_ENVIRONMENTS.find((each) => each.branch === 'ldg-106')!

/** What the build of its web image printed, down to why it stopped. */
const FAILED_BUILD = [
  '[web] #1 FROM node:20-alpine AS build',
  '[web] #2 RUN npm ci   CACHED',
  '[web] #3 RUN npm run build',
  '[web] #3 vite v6.0.3 building for production...',
  '[web] #3 transforming...',
  '[web] #3 error during build:',
  '[web] #3 Error: failed to resolve import "recharts" from "src/pages/overdue/components/owes-most-chart.tsx"',
  '[web] #3 Error: is it installed?',
  '[web] #3 ERROR: process "npm run build" exited with code 1',
]

const COMMIT = { branch: 'ldg-106', commit_sha: 'b83e5f1', machine_name: 'ledger-shared-1', copies_staging_data: false }

const log = [
  ...deployStages(COMMIT)
    .filter(({ stage, service }) => stage === 'download' || service === 'api')
    .flatMap(({ lines }) => lines),
  ...FAILED_BUILD,
].join('\n')

/** The deploy of the bar chart on LDG-106, which stopped building the web image: its chart library was never added. */
export const FAILED_DEPLOY: DeploymentDetail = {
  ...FAILED_ENVIRONMENT.latest!,
  ...COMMIT,
  id: 'deploy-ldg-106-chart',
  commit_message: 'Show who owes most as a bar chart',
  state: 'failed',
  stage: 'build',
  stage_service: 'web',
  error: 'npm run build exited with code 1',
  created_at: '2026-12-02T09:27:10Z',
  finished_at: '2026-12-02T09:28:20Z',
  log,
  log_cursor: log.length,
}
