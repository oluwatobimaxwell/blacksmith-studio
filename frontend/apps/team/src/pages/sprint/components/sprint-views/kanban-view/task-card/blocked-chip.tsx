import { Text, Tooltip, useLayerStyle } from '@blacksmith/ui-kit'

/** That the ticket is blocked, and on Flow what blocks it, on hover. */
export function BlockedChip({ reason }: { reason: string }) {
  const chipStyle = useLayerStyle('boardChip')
  const chip = (
    <Text
      as="span"
      color="danger"
      fontWeight={600}
      data-tone="danger"
      cursor={reason ? 'help' : undefined}
      sx={chipStyle}
    >
      Blocked
    </Text>
  )
  if (!reason) return chip
  return (
    <Tooltip label={reason} placement="top" openDelay={150} hasArrow>
      {chip}
    </Tooltip>
  )
}
