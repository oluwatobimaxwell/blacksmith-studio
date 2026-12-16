import { Server } from 'lucide-react'
import type { ServersSummary } from '@blacksmith/common/infrastructures'
import { InnerSidebarCard } from '@/shared/components/studio-frame'
import { EnvironmentServerRows } from './environment-server-rows'

interface Props {
  /** Its Servers page, or the move there for a section kept in place. */
  href: string | (() => void)
  /** The Servers page is the one open. */
  isActive: boolean
  summary: ServersSummary
}

/** What the environment runs on, at the foot of its sidebar: how its servers stand, coloured by the worst of them,
 *  then each of them. Opens its Servers page. */
export function EnvironmentServersCard({ href, isActive, summary }: Props) {
  return (
    <InnerSidebarCard
      href={href}
      icon={Server}
      title="Servers"
      subtitle={summary.line}
      status={summary.intent}
      tone={summary.intent ?? 'neutral'}
      isActive={isActive}
      footer={summary.rows.length > 0 && <EnvironmentServerRows rows={summary.rows} more={summary.more} />}
    />
  )
}
