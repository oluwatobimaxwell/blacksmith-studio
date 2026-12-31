import type { FieldErrors } from 'react-hook-form'
import { describeHost } from '@blacksmith/common/utils/describe-host'
import type { AppDetails } from './app-details'

/** The App details drawer's folding sections, in order. */
export const APP_DETAIL_SECTIONS = [
  { key: 'icon', title: 'Icon', description: "On its tab, in Studio's menu, in chats and on its page in Apps." },
  { key: 'about', title: 'About', description: 'What people see on its page in Apps.' },
  { key: 'menu', title: "In Studio's menu", description: 'Where its tab is opened from.' },
  { key: 'links', title: 'Links', description: 'Shown on its page, for anyone who wants more.' },
] as const

export type AppDetailSection = (typeof APP_DETAIL_SECTIONS)[number]['key']

/** Which section holds each field, so one with an error can be opened. */
const SECTION_OF: Record<keyof AppDetails, AppDetailSection> = {
  name: 'about',
  description: 'about',
  label: 'menu',
  hint: 'menu',
  section: 'menu',
  website: 'links',
  support: 'links',
}

/** The icon as the drawer has it, for its summary. */
export interface IconState {
  src: string
  isChanged: boolean
}

const iconSummary = ({ src, isChanged }: IconState): string => {
  if (isChanged) return src ? 'New icon, saved with the rest' : 'Removed: its glyph shows instead'
  return src ? 'Its own icon' : ''
}

/** What each section holds now, shown while it is folded; '' for one with nothing in it yet. */
export function appDetailSummaries(details: Partial<AppDetails>, icon: IconState): Record<AppDetailSection, string> {
  const links = [details.website, details.support].filter((link): link is string => Boolean(link)).map(describeHost)
  return {
    icon: iconSummary(icon),
    // The name is at the drawer's head already.
    about: details.description || details.name || '',
    menu: details.label && details.section ? `${details.label} in ${details.section}` : '',
    links: links.join(', '),
  }
}

/** The sections, by index, that hold a field with an error. */
export function appDetailSectionsWithErrors(errors: FieldErrors<AppDetails>): number[] {
  const keys = new Set(Object.keys(errors).map((field) => SECTION_OF[field as keyof AppDetails]))
  return APP_DETAIL_SECTIONS.flatMap((section, index) => (keys.has(section.key) ? [index] : []))
}

/** A section as its step draws it: its number from 1, its title and line, and what it holds now. */
export function appDetailStep(key: AppDetailSection, summaries: Record<AppDetailSection, string>) {
  const index = APP_DETAIL_SECTIONS.findIndex((section) => section.key === key)
  const { title, description } = APP_DETAIL_SECTIONS[index]!
  return { index: index + 1, title, description, summary: summaries[key] }
}
