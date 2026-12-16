import { Flex, Text } from '@blacksmith/ui-kit'
import { CODE_READING_ICONS, type CodeReadingStep } from '../../utils/code-reading'

/** One step of a teammate reading the code, as the Code chat shows its steps: a mark, what it did, and to what. */
export function CodeReadingLine({ step }: { step: CodeReadingStep }) {
  const Icon = CODE_READING_ICONS[step.kind]
  return (
    <Flex align="center" gap="sm" minW={0} color="ink.muted" py="2px">
      <Icon size={13} aria-hidden style={{ flexShrink: 0 }} />
      <Text as="span" fontSize="12.5px" color="inherit" flexShrink={0}>
        {step.action}
      </Text>
      <Text as="span" fontFamily="mono" fontSize="12px" color="ink.faint" isTruncated title={step.target}>
        {step.target}
      </Text>
    </Flex>
  )
}
