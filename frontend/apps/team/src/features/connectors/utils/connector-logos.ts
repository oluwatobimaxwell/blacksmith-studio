import {
  SiAtlassian,
  SiFigma,
  SiLinear,
  SiNotion,
  SiSentry,
  SiStripe,
  SiSupabase,
  SiVercel,
  type IconType,
} from '@icons-pack/react-simple-icons'
import { BookOpen, Library, Plug, type LucideIcon } from 'lucide-react'

/** A connector's mark: the service's own logo, in its own colour (Simple Icons, CC0), or one of ours for a service
 *  Simple Icons has no logo for and for a server a workspace typed in. */
export type ConnectorMark = { kind: 'brand'; Icon: IconType } | { kind: 'ours'; Icon: LucideIcon }

const BRANDS: Record<string, IconType> = {
  linear: SiLinear,
  sentry: SiSentry,
  stripe: SiStripe,
  supabase: SiSupabase,
  notion: SiNotion,
  figma: SiFigma,
  vercel: SiVercel,
  atlassian: SiAtlassian,
}

const OURS: Record<string, LucideIcon> = {
  context7: Library,
  deepwiki: BookOpen,
}

/** The mark a connector is shown with, by the built-in service it was made from. */
export function connectorMark(catalogueKey: string | null | undefined): ConnectorMark {
  const brand = catalogueKey ? BRANDS[catalogueKey] : undefined
  if (brand) return { kind: 'brand', Icon: brand }
  return { kind: 'ours', Icon: (catalogueKey && OURS[catalogueKey]) || Plug }
}
