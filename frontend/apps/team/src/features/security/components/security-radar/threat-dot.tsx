import { Box } from '@chakra-ui/react'
import { Tooltip } from '@blacksmith/ui-kit'
import { clickHere, glowOf, SEVERITY_LOOK, type SecurityFinding } from '../../utils'

interface Props {
  finding: SecurityFinding
  /** Where it sits from its cluster's centre, in pixels. */
  offset: { x: number; y: number }
  size: number
  onPick: () => void
}

/** One threat in its cluster: a dot in its severity's colour, naming it on hover. */
export function ThreatDot({ finding, offset, size, onPick }: Props) {
  const look = SEVERITY_LOOK[finding.severity]
  return (
    <Tooltip label={`${look.label}: ${finding.title}`} openDelay={120} placement="top">
      <Box
        as="button"
        aria-label={`${look.label}: ${finding.title}`}
        position="absolute"
        left="50%"
        top="50%"
        boxSize={`${size}px`}
        ml={`${offset.x - size / 2}px`}
        mt={`${offset.y - size / 2}px`}
        borderRadius="full"
        bg={look.color}
        boxShadow={`0 0 0 1.5px var(--chakra-colors-surface-raised), ${glowOf(look.color, 8)}`}
        transition="transform 160ms cubic-bezier(0.23, 1, 0.32, 1)"
        _hover={{ transform: 'scale(1.45)', zIndex: 1 }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'brand', outlineOffset: '2px' }}
        onClick={clickHere(onPick)}
      />
    </Tooltip>
  )
}
