import { handedThreatsMessage } from '../handed-threats'
import type { StepSpec, TicketChatSpec } from '../ticket-chat'

export const SECURITY_SESSION_ID = 'session-security'
const BRANCH = 'fix/stripe-key-and-raw-sql'

/** Both threats dropped on the chat, and what she wrote. */
const ASKED = handedThreatsMessage(['f-stripe-key', 'f-raw-sql'], 'Fix these two.')

const STEPS: StepSpec[] = [
  { line: 'reading `backend/payments/tests/fixtures.py`' },
  { line: 'searching for `sk_live_`' },
  { line: 'editing `backend/payments/tests/fixtures.py`' },
  { line: 'editing `.github/workflows/ci.yml`' },
  {
    kind: 'said',
    line: 'The key is out of the test: the fixture reads `STRIPE_TEST_KEY`, which CI sets to a test-mode key. Now the raw SQL.',
  },
  { line: 'reading `backend/banking/matching.py`' },
  { line: 'editing `backend/banking/matching.py`' },
  { line: 'running `pytest backend/payments backend/banking -q`', ref: 'call-pytest' },
  {
    kind: 'said',
    line: 'Both fixed and every test passes. The matcher passes the reference as a parameter now. The key is still in the history, so revoke it in Stripe: a new commit cannot take it back. Opening the pull request.',
  },
]

const PYTEST = [
  'collected 52 items',
  '',
  'backend/payments/tests/test_webhooks.py ............   [ 23%]',
  'backend/payments/tests/test_links.py ..........        [ 42%]',
  'backend/banking/tests/test_matching.py ..............  [ 69%]',
  'backend/banking/tests/test_feed.py ................    [100%]',
  '',
  '==================== 52 passed in 4.02s ====================',
].join('\n')

/** Amara's chat fixing the Stripe key and the raw SQL the scan found: her ask, then the pull request. */
export const SECURITY_FIX_SPEC: TicketChatSpec = {
  taskId: SECURITY_SESSION_ID,
  owner: 'amara',
  teammate: 'aleks',
  branch: BRANCH,
  pr: {
    number: 217,
    checks: [
      ['lint', 'passed'],
      ['typecheck', 'passed'],
      ['test (3.12)', 'passed'],
      ['security scan', 'passed'],
      ['build', 'passed'],
    ],
  },
  outputs: { 'call-pytest': PYTEST },
  turns: [
    { asked: ASKED, at: '09:40', state: 'succeeded', steps: STEPS },
    { asked: '', at: '09:50', state: 'succeeded', kind: 'pull_request', steps: [] },
  ],
}
