import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import { iconButtonLook } from '@blacksmith/common'
import { tourAnchor } from '@blacksmith/common/tour'
import { railLabel, type RailBadge, type RailMark as Mark } from './utils'
import { RailCount } from './rail-count'
import { RailMark } from './rail-mark'

interface Props {
  label: string
  icon: ReactNode
  isActive: boolean
  /** The page it opens. */
  href: string
  /** A small number on the icon, such as how many files changed. */
  badge?: RailBadge
  /** A dot on the icon: something is working there, or there is something new. */
  mark?: Mark
  /** The guided tour's name for it. */
  tourId?: string
  onMouseEnter?: () => void
  onClick?: () => void
}

/** One page on the studio's rail: its icon in a circle, on a faint wash while the page is open, and its name on hover. */
export function RailButton({ label, icon, isActive, href, badge, mark, tourId, onMouseEnter, onClick }: Props) {
  const said = railLabel(label, mark)
  return (
    <Tooltip label={said} placement="right" openDelay={300}>
      <Box position="relative" onMouseEnter={onMouseEnter} {...tourAnchor(tourId)}>
        <IconButton
          aria-label={said}
          icon={<>{icon}</>}
          {...iconButtonLook('bar', isActive)}
          as={Link}
          to={href}
          onClick={onClick}
          aria-current={isActive ? 'page' : undefined}
        />
        {badge && <RailCount {...badge} />}
        {mark && <RailMark kind={mark} />}
      </Box>
    </Tooltip>
  )
}
