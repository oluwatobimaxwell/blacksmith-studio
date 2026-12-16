import {
  Bot,
  Building2,
  Flag,
  Github,
  Globe,
  HardDrive,
  KeyRound,
  Mail,
  ServerCog,
  ShieldAlert,
  Sparkles,
  UserRound,
} from 'lucide-react'

/** The wizard's steps, in order, as the rail names them, with the phase each sits in. `key` is the step the backend
 *  marks done; the welcome is done once the code is in. Which steps are required, and which have a test, the backend
 *  says. */
export const SETUP_STEPS = [
  { key: 'welcome', label: 'Welcome', icon: Sparkles, phase: 'Get started' },
  { key: 'checks', label: 'System check', icon: ServerCog, phase: 'Get started' },
  { key: 'address', label: 'Site address', icon: Globe, phase: 'Your server' },
  { key: 'storage', label: 'File storage', icon: HardDrive, phase: 'Your server' },
  { key: 'sign_in', label: 'Sign-in', icon: KeyRound, phase: 'People' },
  { key: 'owner', label: 'Owner account', icon: UserRound, phase: 'People' },
  { key: 'ai', label: 'AI provider', icon: Bot, phase: 'Services' },
  { key: 'github', label: 'GitHub', icon: Github, phase: 'Services' },
  { key: 'email', label: 'Email', icon: Mail, phase: 'Services' },
  { key: 'errors', label: 'Errors', icon: ShieldAlert, phase: 'Services' },
  { key: 'workspace', label: 'Workspace', icon: Building2, phase: 'Finish' },
  { key: 'review', label: 'Review and finish', icon: Flag, phase: 'Finish' },
] as const

export type SetupStepKey = (typeof SETUP_STEPS)[number]['key']

/** Where a step sits in the wizard. */
export function stepIndex(key: SetupStepKey): number {
  return SETUP_STEPS.findIndex((step) => step.key === key)
}
