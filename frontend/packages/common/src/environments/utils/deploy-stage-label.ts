import type { Deployment } from '@blacksmith/api'

/** Where a running deploy has got to, in words: "Building web". Before the runner says, or from one too old to say,
 *  just that it is deploying. */
export function deployStageLabel(deployment: Pick<Deployment, 'stage' | 'stage_service'>): string {
  if (deployment.stage === 'download') return 'Downloading the code'
  if (deployment.stage === 'build')
    return deployment.stage_service ? `Building ${deployment.stage_service}` : 'Building'
  if (deployment.stage === 'copy') return "Copying staging's data"
  if (deployment.stage === 'start') return 'Starting the services'
  return 'Deploying'
}
