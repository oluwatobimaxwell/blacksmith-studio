import { Code2, FileCog, KeyRound, Package, Server, type LucideIcon } from 'lucide-react'
import type { SecurityFinding } from './security-finding'

/** How each kind of finding is shown: its icon, what to call it, and the change that fixes one, in a few words. A
 *  package's change is its upgrade instead, worked out from its advisories. */
export const FINDING_KINDS: Record<SecurityFinding['kind'], { icon: LucideIcon; name: string; change: string }> = {
  dependency: { icon: Package, name: 'Vulnerable package', change: 'Upgrade it' },
  secret: { icon: KeyRound, name: 'Committed secret', change: 'Revoke the secret' },
  code: { icon: Code2, name: 'Unsafe code', change: 'Change the code' },
  config: { icon: FileCog, name: 'Unsafe configuration', change: 'Change the setting' },
  infrastructure: { icon: Server, name: 'Live infrastructure', change: 'Change the environment' },
}

/** The fix a group asks for, as the start of a sentence: `Upgrading tinypool`, `Revoking the secret`, or fixing what
 *  a setting or an environment gets wrong. */
export function fixStep(group: { kind: SecurityFinding['kind']; title: string }): string {
  if (group.kind === 'dependency') return `Upgrading ${group.title}`
  if (group.kind === 'secret') return 'Revoking the secret'
  return `Fixing "${group.title}"`
}
