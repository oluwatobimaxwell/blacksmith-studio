import { Text, useLayerStyle } from '@blacksmith/ui-kit'
import { sprintCode } from '@blacksmith/common'

/** A sprint's code, S01, in a small mono chip. */
export function SprintCodeChip({ number }: { number: number }) {
  const chipStyle = useLayerStyle('sprintCode')
  return (
    <Text
      fontFamily="mono"
      fontSize="11px"
      color="ink"
      fontWeight={600}
      letterSpacing="0.06em"
      px="sm"
      py="2px"
      bg="surface.raised"
      borderRadius="xs"
      sx={chipStyle}
    >
      {sprintCode(number)}
    </Text>
  )
}
