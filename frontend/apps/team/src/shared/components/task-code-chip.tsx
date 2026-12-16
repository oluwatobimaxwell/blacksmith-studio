import { PlaceLink } from '@blacksmith/common/place'
import { Link, Text } from '@blacksmith/ui-kit'

const CHIP = {
  fontFamily: 'mono',
  fontSize: '11px',
  px: '6px',
  py: '1px',
  borderRadius: 'xs',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  flexShrink: 0,
} as const

/** A task's code in a small mono chip; a way into the task when given where it opens, lighting on hover. */
export function TaskCodeChip({ code, to }: { code: string; to?: string }) {
  if (!to) {
    return (
      <Text as="span" color="ink" {...CHIP}>
        {code}
      </Text>
    )
  }
  return (
    <Link
      as={PlaceLink}
      to={to}
      color="ink.muted"
      _hover={{ color: 'ink', borderColor: 'border', textDecoration: 'none' }}
      {...CHIP}
    >
      {code}
    </Link>
  )
}
