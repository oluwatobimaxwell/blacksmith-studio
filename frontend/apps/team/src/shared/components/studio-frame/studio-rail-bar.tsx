import type { ReactNode } from 'react'
import { useBelowBreakpoint } from '@/shared/hooks'
import { PhoneRailBar } from './phone/phone-rail-bar'
import { RailColumn } from './rail-column'
import type { RailEntry } from './utils'

interface Props {
  entries: readonly RailEntry[]
  /** What the rail is called, for a screen reader. */
  label: string
  /** Above the first entry, at the very top: such as the project, to switch from. */
  header?: ReactNode
  /** Under the last entry, at the very foot: such as the account. */
  footer?: ReactNode
  /** On a phone, at the top of More, in place of the header: such as the project as a row to switch from. */
  moreTop?: ReactNode
  /** On a phone, at the foot of More, in place of the footer: such as the account as a row. */
  moreFoot?: ReactNode
}

/** A studio's pages: down its left edge (RailColumn), or on a phone as tabs along the foot of the screen, at most five
 *  (PhoneRailBar). */
export function StudioRailBar({ entries, label, header, footer, moreTop, moreFoot }: Props) {
  const isPhone = useBelowBreakpoint('md')
  const shown = entries.filter((entry) => !entry.isHidden)
  if (isPhone) return <PhoneRailBar entries={shown} label={label} moreTop={moreTop} moreFoot={moreFoot} />
  return <RailColumn entries={shown} label={label} header={header} footer={footer} />
}
