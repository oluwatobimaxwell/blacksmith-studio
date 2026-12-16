/** What setup says while it runs and once it is done: a team's project opens straight away, with no one to meet. */
export function setupProgressCopy(
  projectName: string,
  { isReady, isFailed }: { isReady: boolean; isFailed: boolean },
): { title: string; description: string } {
  if (isFailed) {
    return {
      title: `${projectName} is not set up yet`,
      description: 'Something stopped setup. Try again to start it over.',
    }
  }
  return isReady
    ? {
        title: `${projectName} is ready`,
        description: 'The team can read your code. Open the project to plan the first sprint.',
      }
    : {
        title: `Setting up ${projectName}`,
        description:
          'The team needs to read your code before it can plan and review. This can take a few minutes; you can leave and come back.',
      }
}

/** The way out of setup, into the project. */
export const OPEN_PROJECT = { ready: 'Open project', waiting: 'Open without waiting' }
