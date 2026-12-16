import { createElement, type ReactNode } from 'react'
import type { DeployTarget } from '@blacksmith/api'
import type { SwitcherItem } from '@blacksmith/ui-kit'
import { kindLabel } from '@blacksmith/common/environments'
import {
  ENVIRONMENT_SECTION_GROUPS,
  ENVIRONMENT_SECTIONS,
  EnvironmentMark,
  environmentSectionHref,
  type EnvironmentSection,
} from '@blacksmith/common/infrastructures'
import { environmentFace } from './environment-face'
import type { InnerSidebarHint } from '@/shared/components/studio-frame'
import { sectionHint } from './section-hint'
import { sectionMeta } from './section-meta'

/** One of the open environment's pages, as the sidebar links it. */
export interface EnvironmentSectionLink {
  /** Its page, or the move there for a section kept in place. */
  to: string | (() => void)
  label: string
  icon: ReactNode
  isActive: boolean
  /** What is going on there worth a look, at the end of its row. */
  hint: InnerSidebarHint | null
  /** Under its name, such as its newest deploy. */
  meta?: string
}

/** The open environment's pages by group, as the sidebar shows them. */
export interface EnvironmentSectionGroups {
  groups: { title: string; links: EnvironmentSectionLink[] }[]
}

/** An environment as the switcher lists it: its mark, its name, and its type with how it stands. */
export function toSwitcherItem(environment: DeployTarget): SwitcherItem {
  return {
    id: environment.id,
    label: environment.name,
    description: `${kindLabel(environment.kind)} · ${environmentFace(environment).label}`,
    avatar: createElement(EnvironmentMark, { kind: environment.kind, size: 22 }),
  }
}

/** The open environment's pages by group, the one open marked, each with what is going on there; `linkTo` says how a
 *  row opens its page. */
export function environmentSectionGroups(
  environmentHref: string,
  segment: string,
  environment: DeployTarget,
  linkTo: (href: string) => EnvironmentSectionLink['to'],
): EnvironmentSectionGroups {
  const link = (section: EnvironmentSection): EnvironmentSectionLink => ({
    to: linkTo(environmentSectionHref(environmentHref, section.segment)),
    label: section.label,
    icon: createElement(section.icon, { size: 14 }),
    isActive: section.segment === segment,
    hint: sectionHint(section.segment, environment),
    meta: sectionMeta(section.segment, environment),
  })
  return {
    groups: ENVIRONMENT_SECTION_GROUPS.map((title) => ({
      title,
      links: ENVIRONMENT_SECTIONS.filter((section) => section.group === title).map(link),
    })),
  }
}
