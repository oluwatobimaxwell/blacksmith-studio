import {
  AlertTriangle,
  Ban,
  CircleAlert,
  CircleDot,
  GitPullRequest,
  ServerCrash,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react'
import type { NeedKind } from './need-item'

/** How each kind of need looks in the list: its glyph and the colour token its tile is tinted with. */
export const NEED_LOOK: Record<NeedKind, { icon: LucideIcon; color: string }> = {
  outage: { icon: ServerCrash, color: 'danger' },
  security: { icon: ShieldAlert, color: 'danger' },
  security_minor: { icon: ShieldAlert, color: 'warning' },
  environment: { icon: AlertTriangle, color: 'warning' },
  blocked: { icon: Ban, color: 'danger' },
  attention: { icon: CircleAlert, color: 'blue.400' },
  review: { icon: GitPullRequest, color: 'success' },
  task: { icon: CircleDot, color: 'ink.muted' },
}
