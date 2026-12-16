import type { EnvironmentGlance } from '@blacksmith/api'
import { environmentHealth, isActionable, type ActionableNoticeKind } from '@blacksmith/common/environments'
import { environmentHref, environmentNoticeHref } from '@blacksmith/common/infrastructures'
import type { NeedItem } from './need-item'

interface NeedCopy {
  title: string
  action: string
  /** Why, when the notice's own words do not say it. */
  why?: (environment: EnvironmentGlance) => string
  /** Only those who manage the project can act on it. */
  forManagers?: boolean
  /** It serves nothing: an outage, listed first and marked in red. */
  isOutage?: (environment: EnvironmentGlance) => boolean
}

/** How Needs you words each notice that asks someone to act. */
const NEED_COPY: Record<ActionableNoticeKind, NeedCopy> = {
  failed: {
    title: 'The newest deploy failed',
    action: 'View logs',
    why: (environment) =>
      environment.live
        ? 'It still serves the last deploy that worked.'
        : 'Nothing is being served until a deploy works.',
    isOutage: (environment) => !environment.live,
  },
  down: { title: 'It is down', action: 'Open', isOutage: () => true },
  degraded: { title: 'Not all of it is running', action: 'Open' },
  redeploy: {
    title: 'Changes wait for a redeploy',
    action: 'Redeploy',
    why: () => 'Its branch, configuration or variables changed after its last deploy.',
    forManagers: true,
  },
  no_servers: {
    title: 'It deploys nowhere yet',
    action: 'Pick servers',
    why: () => 'Pick the servers it deploys to.',
    forManagers: true,
  },
}

/** What each environment asks of the reader: its notices that need someone to act, those for managers only to them.
 *  The project's Needs you and the workspace's both read it. */
export function environmentNeeds(
  environments: EnvironmentGlance[],
  canManage: boolean,
  infrastructuresHref: string,
): NeedItem[] {
  return environments.flatMap((environment) =>
    environmentHealth(environment)
      .notices.filter(isActionable)
      .flatMap((notice): NeedItem[] => {
        const copy = NEED_COPY[notice.kind]
        if (copy.forManagers && !canManage) return []
        return [
          {
            key: `${notice.kind}-${environment.id}`,
            kind: copy.isOutage?.(environment) ? 'outage' : 'environment',
            code: environment.name.toUpperCase(),
            title: copy.title,
            why: copy.why?.(environment) ?? notice.text,
            action: copy.action,
            href: environmentNoticeHref(environmentHref(infrastructuresHref, environment.id), notice),
          },
        ]
      }),
  )
}
