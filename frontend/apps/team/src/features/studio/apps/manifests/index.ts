import type { AppManifest } from '../types'
import { ARTIFACTS_APP } from './artifacts'
import { CHANGES_APP } from './changes'
import { CODE_APP } from './code'
import { GO_LIVE_APP } from './go-live'
import { INFRASTRUCTURES_APP } from './infrastructures'
import { PREVIEWS_APP } from './previews'
import { REVIEWS_APP } from './reviews'
import { SECURITY_APP } from './security'
import { TEST_CASES_APP } from './test-cases'
import { TICKETS_APP } from './tickets'

/** The apps that ship with Studio, in the order the work goes: doing it, checking it, shipping it. */
export const BUILT_IN_APPS: readonly AppManifest[] = [
  TICKETS_APP,
  ARTIFACTS_APP,
  CODE_APP,
  CHANGES_APP,
  TEST_CASES_APP,
  REVIEWS_APP,
  SECURITY_APP,
  PREVIEWS_APP,
  INFRASTRUCTURES_APP,
  GO_LIVE_APP,
]
