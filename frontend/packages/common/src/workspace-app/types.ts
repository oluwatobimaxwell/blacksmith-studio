import type { LucideIcon } from 'lucide-react'
import type { OrganizationKindEnum } from '@blacksmith/api'

export type WorkspaceKind = OrganizationKindEnum

/** A kind of workspace, as setup offers it. */
export interface WorkspaceKindOption {
  kind: WorkspaceKind
  title: string
  description: string
  icon: LucideIcon
  /** How setup asks for the workspace's name; absent for a personal
   *  one, which takes its owner's. */
  naming?: { placeholder: string; helper: string }
}

/** The app this is, as far as workspaces go: the kinds it is used for,
 *  and where the others are. Every workspace lives in exactly one app. */
export interface WorkspaceApp {
  kinds: readonly WorkspaceKind[]
  /** What setup offers, in order. One of another app's kinds continues there. */
  setupKinds: WorkspaceKindOption[]
  /** The other app, where every other kind of workspace lives. */
  otherAppUrl: string
}
