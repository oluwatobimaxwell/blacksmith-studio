import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

export type KpiTone = 'default' | 'warning' | 'danger'

const TONE_COLOR: Record<KpiTone, string> = {
  default: 'ink',
  warning: 'warning',
  danger: 'danger',
}

interface KpiTileProps {
  label: string
  value: string
  /** A mono footnote under the value: a rate, a sample size, a date. */
  sub?: string
  /** Render the value in the sans face (for words and dates, not counts). */
  plain?: boolean
  valueTone?: KpiTone
  subTone?: KpiTone
}

export function KpiTile({
  label,
  value,
  sub,
  plain = false,
  valueTone = 'default',
  subTone = 'default',
}: KpiTileProps) {
  return (
    <Box bg="surface.raised" px="lg" py="md" minW={0}>
      <Text variant="eyebrow" color="ink.muted">
        {label}
      </Text>
      <Text
        mt="8px"
        fontFamily={plain ? 'body' : 'mono'}
        fontSize={plain ? '20px' : '28px'}
        fontWeight={plain ? '600' : '500'}
        color={TONE_COLOR[valueTone]}
        lineHeight="1"
        letterSpacing={plain ? '-0.01em' : '-0.03em'}
        isTruncated
      >
        {value}
      </Text>
      {sub && (
        <Text
          mt="6px"
          fontSize="11.5px"
          fontFamily="mono"
          color={subTone === 'default' ? 'ink.muted' : TONE_COLOR[subTone]}
        >
          {sub}
        </Text>
      )}
    </Box>
  )
}
