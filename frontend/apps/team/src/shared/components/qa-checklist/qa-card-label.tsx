import type { LucideIcon } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** The small icon and eyebrow that names a tinted part of a case. */
export function QaCardLabel({
  icon: Icon,
  label,
  tone,
}: {
  icon: LucideIcon
  label: string
  tone: 'success' | 'danger'
}) {
  return (
    <Flex align="center" gap="xs" color={tone}>
      <Icon size={13} aria-hidden />
      <Text as="span" variant="eyebrow" color={tone}>
        {label}
      </Text>
    </Flex>
  )
}
