import { ChevronRight } from 'lucide-react'
import { Flex, type FlexProps } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { ActivityStepIcon } from '@/shared/components/activity-log'
import { timeOfDay } from '../../utils/time-of-day'
import { type ToolStep } from '../../conversation/utils/timeline-types'

interface Props {
  step: ToolStep
  /** The step under way: a spinner on it. */
  isActive?: boolean
  /** A change to a file: the row names the file, and opens it. */
  onOpen?: () => void
}

// Centred: the icon, the time and the chevron sit level with the text, one line or two.
const ROW: FlexProps = { align: 'center', gap: 'sm', w: 'full', minW: 0, px: 'md', py: '8px', textAlign: 'left' }

/**
 * One step, as a compact row: what it did on the first line, what it did
 * it to on the second. A change to a file names the file first and its
 * folder beneath, and opens it.
 */
export function StepRow({ step, isActive = false, onOpen }: Props) {
  const description = onOpen ? step.target?.context : step.target?.full
  const content = (
    <>
      <ActivityStepIcon kind={step.kind} isActive={isActive} />
      <Flex direction="column" flex={1} minW={0} gap="1px">
        <Flex align="baseline" gap="xs" minW={0}>
          <Text
            fontSize="12.5px"
            color="ink"
            fontWeight={isActive ? 600 : 500}
            flexShrink={onOpen ? 0 : 1}
            minW={0}
            isTruncated
            title={step.target ? undefined : step.line}
          >
            {step.action}
          </Text>
          {onOpen && step.target && (
            <Text fontFamily="mono" fontSize="12px" color="ink" fontWeight={500} isTruncated title={step.target.full}>
              {step.target.name}
            </Text>
          )}
        </Flex>
        {description && (
          <Text fontFamily="mono" fontSize="11px" color="ink.faint" isTruncated title={step.target?.full}>
            {description}
          </Text>
        )}
      </Flex>
      <Text fontSize="11px" color="ink.faint" flexShrink={0} sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {timeOfDay(step.at)}
      </Text>
      {onOpen && (
        <Flex color="ink.faint" flexShrink={0}>
          <ChevronRight size={13} aria-hidden />
        </Flex>
      )}
    </>
  )

  if (!onOpen) return <Flex {...ROW}>{content}</Flex>
  return (
    <Flex
      as="button"
      type="button"
      onClick={onOpen}
      {...ROW}
      _hover={{ bg: 'surface.subtle' }}
      transition="background 120ms ease"
    >
      {content}
    </Flex>
  )
}
