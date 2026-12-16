import { Box, type BoxProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Surface } from '../../atoms/surface'
import { Text } from '../../atoms/text'

export type StatCardTone = 'default' | 'accent' | 'success' | 'warning' | 'danger'

export type StatCardSize = 'sm' | 'md'

const toneColor: Record<StatCardTone, string> = {
  default: 'ink',
  accent: 'brand',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
}

// Two sizes — `sm` is the tight dashboard chip (good for dense stat
// strips); `md` is the airier, larger-typography tile used as the
// headline KPI row on a page.
const sizeStyles: Record<
  StatCardSize,
  {
    borderRadius: string
    px: string
    py: string
    valueFontSize: string
    valueLineHeight: string
    labelFontSize: string
    labelFontWeight: number
    labelLetterSpacing: string
    labelMt: string
  }
> = {
  sm: {
    borderRadius: 'sm',
    px: '12px',
    py: '10px',
    valueFontSize: '20px',
    valueLineHeight: 'snug',
    labelFontSize: '10px',
    labelFontWeight: 500,
    labelLetterSpacing: '0.06em',
    labelMt: '2px',
  },
  md: {
    borderRadius: 'md',
    px: 'md',
    py: 'md',
    valueFontSize: '24px',
    valueLineHeight: '1.1',
    labelFontSize: '11px',
    labelFontWeight: 500,
    labelLetterSpacing: '0.08em',
    labelMt: '6px',
  },
}

export interface StatCardProps extends BoxProps {
  value: ReactNode
  label: ReactNode
  tone?: StatCardTone
  /** A quieter line under the label, e.g. what the value is out of. */
  detail?: ReactNode
  /** Visual density. Defaults to `'sm'` (compact). Use `'md'` for the
   *  airier, larger-typography variant — typical headline KPI rows. */
  size?: StatCardSize
}

export function StatCard({ value, label, tone = 'default', size = 'sm', detail, ...rest }: StatCardProps) {
  const s = sizeStyles[size]
  return (
    <Surface borderRadius={s.borderRadius} px={s.px} py={s.py} {...rest}>
      <Box
        fontFamily="mono"
        fontSize={s.valueFontSize}
        fontWeight={600}
        letterSpacing="-0.02em"
        color={toneColor[tone]}
        lineHeight={s.valueLineHeight}
      >
        {value}
      </Box>
      <Text
        fontSize={s.labelFontSize}
        fontWeight={s.labelFontWeight}
        letterSpacing={s.labelLetterSpacing}
        textTransform="uppercase"
        color="ink.muted"
        mt={s.labelMt}
      >
        {label}
      </Text>
      {detail && (
        <Text fontSize="12px" color="ink.faint" mt="2px" noOfLines={1}>
          {detail}
        </Text>
      )}
    </Surface>
  )
}
