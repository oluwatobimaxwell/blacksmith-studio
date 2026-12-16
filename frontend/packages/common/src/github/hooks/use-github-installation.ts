import { githubInstallationRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Whether the Blacksmith App is on this person's own GitHub account.
 *
 * Connecting and installing are two different grants, and everybody
 * arrives holding only the first. The token a connection yields is a
 * user-to-server token: it carries whatever the App's installations
 * carry, which with no installation is nothing at all. So this is the
 * question any surface that means to *write* to their account has to
 * ask first, rather than discovering it in a 403.
 *
 * `installed` is about their personal account specifically. An install
 * on one of their organisations is a real install and buys them
 * nothing here, because the repository the wizard creates is theirs.
 */
export function useGithubInstallation(options?: { enabled?: boolean }) {
  const query = useApiQuery({
    ...githubInstallationRetrieveOptions(),
    enabled: options?.enabled ?? true,
    // The install happens in another tab, so coming back is when to look again.
    refetchOnWindowFocus: (asked) => (asked.state.data?.installed ? false : 'always'),
  })

  return {
    ...query,
    /** Undefined until the answer lands — a prompt that flashes at
     *  people who need no install is worse than one that waits. */
    isInstalled: query.data?.installed,
    installUrl: query.data?.install_url ?? '',
  }
}
