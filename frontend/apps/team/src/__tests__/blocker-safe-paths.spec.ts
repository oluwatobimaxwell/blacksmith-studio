/**
 * The dev server serves every source file at its own path, and a
 * content blocker matches those paths against the same filter lists
 * it uses on the open web. EasyPrivacy's `/analytics/event` rule once
 * blocked `src/shared/analytics/events.ts`; `main.tsx` imported it
 * statically, so one refused module failed the whole graph before
 * React mounted, and the app was a blank page in any browser running
 * uBlock. Production is bundled and unaffected; dev is where the team
 * lives.
 *
 * The words below are the path segments the major lists (EasyList,
 * EasyPrivacy, uBlock, AdGuard, Fanboy) match generically, with no
 * domain anchor. Naming around them costs nothing.
 */

import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { filesUnder } from '@blacksmith/test-utils'

const FRONTEND = resolve(__dirname, '../../../..')
const SERVED = [join(FRONTEND, 'apps/team/src'), join(FRONTEND, 'packages')]

// `track` on its own is a segment the lists match (`/track.`, `/track/`),
// while `track-card` is a learning track and no list cares.
const BAIT =
  /(^|\/)(?:(?:analytics?|gtag|ga4?|pixel|beacon|telemetry|tracking|tracker|adserver|advert|ads)(?:[/._-]|$)|track(?:[/.]|$))/i

describe('served source paths', () => {
  it('should not look like tracking or ad URLs to a content blocker', () => {
    const offenders = SERVED.flatMap(filesUnder)
      .map((file) => relative(FRONTEND, file))
      .filter((path) => BAIT.test(path))

    expect(offenders).toEqual([])
  })
})
