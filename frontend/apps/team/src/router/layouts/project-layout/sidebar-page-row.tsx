import { Link } from 'react-router-dom'
import { NavItem } from '@blacksmith/ui-kit'
import { tourAnchor } from '@blacksmith/common/tour'
import type { SidebarRow } from './project-rail/utils'
import { RowAlert } from './row-alert'
import { RowCount } from './row-count'

/** One page in the sidebar, current while it is open, with how many wait there or how its subject stands. */
export function SidebarPageRow({ row }: { row: SidebarRow }) {
  return (
    <NavItem
      as={Link}
      to={row.href}
      tone="canvas"
      icon={row.icon}
      label={row.label}
      aria-label={row.ariaLabel}
      isActive={row.isActive}
      {...tourAnchor(row.tourId)}
      badge={row.alert ? <RowAlert alert={row.alert} /> : <RowCount count={row.count} />}
    />
  )
}
