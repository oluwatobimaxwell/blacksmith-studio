import type { ReactNode } from 'react'
import { Surface } from '@blacksmith/ui-kit'
import { CardEmpty } from './card-empty'
import { DashboardCardHead } from './dashboard-card-head'

interface Props {
  title: string
  /** 13px lucide glyph before the title. Large and grey, it is also the empty state's picture. */
  icon: ReactNode
  /** On the right of the card's head, such as a link to more. */
  action?: ReactNode
  /** Set when there is nothing to show, in place of its children: a line the card says under its icon, or an empty
   *  state of its own, such as one saying all is well. */
  empty?: ReactNode
  children?: ReactNode
}

/** One card of a dashboard: its name and icon across the top, what it shows under them, or why there is nothing. */
export function DashboardCard({ title, icon, action, empty, children }: Props) {
  return (
    <Surface
      as="section"
      aria-label={title}
      p={{ base: 'md', md: 'lg' }}
      h="full"
      minW={0}
      display="flex"
      flexDirection="column"
    >
      <DashboardCardHead title={title} icon={icon} action={action} mb="md" />
      {typeof empty === 'string' ? <CardEmpty icon={icon}>{empty}</CardEmpty> : empty || children}
    </Surface>
  )
}
