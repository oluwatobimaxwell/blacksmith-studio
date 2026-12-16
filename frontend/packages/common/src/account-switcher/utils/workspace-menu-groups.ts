import type { LucideIcon } from 'lucide-react'
import type { RouteTab } from '../../route-tabs'
import type { AccountLinkGroup } from '../types'
import { menuLink } from './menu-link'

/** A page of the workspace the account menu can open. */
export interface WorkspaceMenuPage {
  key: string
  label: string
  icon: LucideIcon
  href: string
  /** Lit only on the page itself, not the pages beneath it: the workspace's own root. */
  exact?: boolean
}

/** Pages listed as one row: it opens the first of them and is lit on any, as a section of the settings modal is. */
export interface WorkspaceMenuFold {
  key: string
  label: string
  icon: LucideIcon
  tabs: readonly RouteTab[]
}

interface WorkspaceMenuInput {
  /** Pages with a row each, in order. */
  pages: WorkspaceMenuPage[]
  /** Pages folded into a row each, after them, in order; one with none this person may open is left out. */
  folds: WorkspaceMenuFold[]
  pathname: string
  navigate: (to: string) => void
}

/** The workspace's pages in the account menu, all under Workspace: its own pages, then a row for each fold. Each row
 *  lit where the person already is. */
export function workspaceMenuGroups({ pages, folds, pathname, navigate }: WorkspaceMenuInput): AccountLinkGroup[] {
  const pageLinks = pages.map((page) =>
    menuLink({
      ...page,
      to: page.href,
      isCurrent: page.exact ? pathname === page.href : pathname.startsWith(page.href),
      navigate,
    }),
  )
  const foldLinks = folds.flatMap((fold) => {
    const first = fold.tabs[0]
    if (!first) return []
    const isCurrent = fold.tabs.some((tab) => pathname.startsWith(tab.href))
    return [menuLink({ key: fold.key, label: fold.label, icon: fold.icon, to: first.href, isCurrent, navigate })]
  })
  return [{ key: 'workspace', title: 'Workspace', links: [...pageLinks, ...foldLinks] }]
}
