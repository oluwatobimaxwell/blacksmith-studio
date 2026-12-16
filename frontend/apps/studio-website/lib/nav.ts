import type { LucideIcon } from 'lucide-react'
import { BookOpen, Building2, Gem, HelpCircle, Home, Layers, Mic, Server } from 'lucide-react'
import { FEATURE_GROUP_ORDER, type FeatureGroup } from '@/data/features/feature-groups'
import { FEATURES } from '@/data/features/features'
import { sectionHref } from './section-href'
import { APP_URL, EXPERIENCE_URL, PODCAST_LISTED } from './site-meta'
import { HomeSection, Path, homeSectionHref } from './paths'

export interface NavLink {
  label: string
  href: string
  icon?: LucideIcon
  /** The home page section it jumps to, so the sidebar can mark the one being read. */
  section?: HomeSection
}

export interface NavGroup {
  title?: string
  links: NavLink[]
}

function sectionLink(section: HomeSection, label: string, icon: LucideIcon): NavLink {
  return { label, href: sectionHref(section), icon, section }
}

export const EARLY_ACCESS_LINK: NavLink = { label: 'Join early access', href: homeSectionHref(HomeSection.EarlyAccess) }
export const SELF_HOST_GUIDE_LINK: NavLink = { label: 'How self-hosting works', href: Path.SelfHost }
/** The studio in the cloud, open now: the main call to action everywhere. */
export const GET_STARTED_LINK: NavLink = { label: 'Get started', href: APP_URL }
export const WAYS_LINK: NavLink = { label: 'Ways to run it', href: homeSectionHref(HomeSection.Ways) }
export const DEDICATED_LINK: NavLink = { label: 'Dedicated setup', href: Path.Dedicated }
const PODCAST_LINK: NavLink = { label: 'Podcast', href: Path.Podcast }

/** The podcast's link, while the podcast is listed. */
function podcastLinks(link: NavLink): NavLink[] {
  return PODCAST_LISTED ? [link] : []
}

function featureGroupLinks(group: FeatureGroup): NavLink[] {
  return FEATURES.filter((feature) => feature.group === group).map((feature) =>
    sectionLink(feature.section, feature.label, feature.icon),
  )
}

/** The sidebar, top to bottom: home, the features under each part of the work, then running it. */
export const SIDEBAR_GROUPS: NavGroup[] = [
  {
    links: [
      { label: 'Home', href: Path.Home, icon: Home },
      { label: 'Why Studio', href: Path.Why, icon: Gem },
    ],
  },
  ...FEATURE_GROUP_ORDER.map((group) => ({
    title: group,
    links: featureGroupLinks(group),
  })),
  {
    title: 'Running it',
    links: [
      { ...WAYS_LINK, icon: Layers, section: HomeSection.Ways },
      { label: 'Self-host', href: Path.SelfHost, icon: Server, section: HomeSection.SelfHost },
      { ...DEDICATED_LINK, icon: Building2 },
      sectionLink(HomeSection.Questions, 'Questions', HelpCircle),
    ],
  },
  {
    title: 'Read',
    links: [
      { label: 'Blog', href: Path.Blog, icon: BookOpen, section: HomeSection.Blog },
      ...podcastLinks({ ...PODCAST_LINK, icon: Mic }),
    ],
  },
]

/** The features the footer names, in the page's order. */
const FOOTER_FEATURES: HomeSection[] = [
  HomeSection.Sprints,
  HomeSection.Tickets,
  HomeSection.Review,
  HomeSection.Deploys,
  HomeSection.Security,
]

function footerFeatureLinks(): NavLink[] {
  return FEATURES.filter((feature) => FOOTER_FEATURES.includes(feature.section)).map((feature) => ({
    label: feature.label,
    href: sectionHref(feature.section),
  }))
}

/** The footer's columns of links. */
export const FOOTER_GROUPS: NavGroup[] = [
  { title: 'Product', links: [{ label: 'Why Studio', href: Path.Why }, ...footerFeatureLinks()] },
  {
    title: 'Run it',
    links: [{ label: 'Cloud', href: APP_URL }, { label: 'Self-host', href: Path.SelfHost }, DEDICATED_LINK, WAYS_LINK],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', href: Path.Blog },
      ...podcastLinks(PODCAST_LINK),
      { label: 'Questions', href: homeSectionHref(HomeSection.Questions) },
    ],
  },
  { title: 'Company', links: [{ label: 'Blacksmith Experience', href: EXPERIENCE_URL }] },
]

/** The icon the sidebar gives a home page section, so a link to it elsewhere carries the same one. */
export function sectionIcon(section: HomeSection): LucideIcon | undefined {
  return SIDEBAR_GROUPS.flatMap((group) => group.links).find((link) => link.section === section)?.icon
}
