import { AccordionButton, AccordionItem, AccordionPanel, Flex } from '@chakra-ui/react'
import { Pencil } from 'lucide-react'
import { Surface } from '../../atoms/surface'
import { Text } from '../../atoms/text'
import { StepBadge } from './step-badge'

export interface AccordionPanelItemProps {
  index: number
  title: string
  summary: string
  isComplete: boolean
  isDisabled?: boolean
  /** Offer Edit on every folded item, not only the finished ones: for a
   *  form whose parts are all optional. */
  isAlwaysEditable?: boolean
  children: React.ReactNode
}

export function AccordionPanelItem({
  index,
  title,
  summary,
  isComplete,
  isDisabled = false,
  isAlwaysEditable = false,
  children,
}: AccordionPanelItemProps) {
  return (
    <AccordionItem isDisabled={isDisabled} border="none" mb="md" _last={{ mb: 0 }}>
      {({ isExpanded }) => (
        <Surface borderRadius="lg" p={0}>
          <AccordionButton
            px="lg"
            py="md"
            gap="md"
            opacity={isDisabled ? 0.55 : 1}
            _hover={!isDisabled ? { bg: 'surface.raised' } : { bg: 'transparent' }}
            _expanded={{ bg: 'transparent' }}
          >
            <StepBadge index={index} isComplete={isComplete} isActive={isExpanded} />
            <Flex direction="column" flex={1} minW={0} textAlign="left">
              <Text fontSize="14px" fontWeight={600} color="ink">
                {title}
              </Text>
              {!isExpanded && summary && (
                <Text fontSize="12px" color="ink.muted" noOfLines={1}>
                  {summary}
                </Text>
              )}
            </Flex>
            {/* A finished step folds to a title and an answer, which
                reads as a receipt rather than something you can open.
                Said out loud instead. Not a nested button: the whole
                header is already the target, and a button inside a
                button is invalid. */}
            {(isComplete || isAlwaysEditable) && !isExpanded && !isDisabled && (
              <Flex align="center" gap="xs" color="ink.faint" flexShrink={0} aria-hidden>
                <Pencil size={12} strokeWidth={1.75} />
                <Text fontSize="12px" fontWeight={500}>
                  Edit
                </Text>
              </Flex>
            )}
          </AccordionButton>
          <AccordionPanel pb="lg" px="lg" pt="0">
            {isExpanded && children}
          </AccordionPanel>
        </Surface>
      )}
    </AccordionItem>
  )
}
