import {
  Braces,
  Folder,
  Mail,
  PackagePlus,
  PackageX,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { AuditLine } from './audit-line'

/** The icon beside each kind of audit entry. */
export const AUDIT_ICONS: Record<AuditLine['action'], LucideIcon> = {
  api_call: Braces,
  tool_call: Wrench,
  ai_call: Sparkles,
  email_sent: Mail,
  installed: PackagePlus,
  updated: RefreshCw,
  permissions_changed: ShieldCheck,
  projects_changed: Folder,
  suspended: Pause,
  resumed: Play,
  removed: PackageX,
}
