import type { BusyWithEnum } from '@blacksmith/api'

/** What the work holding a sandbox is doing, in a few words. */
export const SANDBOX_WORK: Record<BusyWithEnum, string> = {
  implement: 'Writing the code',
  review: 'Reviewing the code',
  publish: 'Posting the review',
  pull_request: 'Describing the pull request',
  qa: 'Writing test cases',
  scan: 'Running a security scan',
  base: 'Building the project base',
  app_save: 'Saving an app file',
  app_build: 'Building an app to publish',
}
