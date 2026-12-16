import { startSnipAgent } from '../../../../../packages/snip-agent/src/agent'

/** The snip agent on the stand-in Ledger page, answering the studio: the probe, on its own port. */
startSnipAgent({ page: window, allowed: new Set(['http://localhost:5186']) })
