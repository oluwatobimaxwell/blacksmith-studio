import { BRAND_NAME } from '@/shared/brand'

interface DisconnectCopy {
  title: string
  description: string
}

const COPY_BY_REASON: Record<string, DisconnectCopy> = {
  oauth_missing: {
    title: "GitHub isn't connected yet",
    description: `Connect your GitHub account so ${BRAND_NAME} can link the repo, install the reviewer App, and open pull requests.`,
  },
  oauth_revoked: {
    title: 'GitHub access was revoked',
    description:
      'The grant was removed on github.com. Reconnect to bring back reviews and the agents reading your code.',
  },
  repo_missing: {
    title: 'No repo linked yet',
    description: `Pick the GitHub repo ${BRAND_NAME} should work in. Once it is linked, install the reviewer App to finish.`,
  },
  app_missing: {
    title: "Reviewer App isn't installed",
    description:
      'The reviewer App needs to be on the repo so the team can open pull requests and post reviews, and agents can read your code. It is linked straight away if you installed it before.',
  },
  app_uninstalled: {
    title: 'Reviewer App was uninstalled',
    description: 'The App was removed on github.com. Reinstall it so reviews can carry on.',
  },
  repo_inaccessible: {
    title: 'Repo is no longer accessible',
    description:
      "GitHub no longer lets the App see this repo: it may have been renamed, deleted, or taken off the App's repos. Link a different repo to carry on.",
  },
}

/** What the repository card says for why GitHub is not ready. */
export function disconnectCopy(reason: string): DisconnectCopy {
  return (
    COPY_BY_REASON[reason] ?? {
      title: 'GitHub needs attention',
      description: 'Something needs fixing before the team can work in the repo.',
    }
  )
}
