import type { ReactNode } from 'react'
import { AccordionPanelItem, Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  /** Its number in the list, from 1. */
  index: number
  title: string
  /** What it holds now, shown while it is folded; a step with something in it is ticked. */
  summary: string
  description?: string
  children: ReactNode
}

/** One folding step of a settings drawer, opened in any order: a number that ticks once it holds something, and what
 *  it holds while folded. */
export function SettingsStep({ index, title, summary, description, children }: Props) {
  return (
    <AccordionPanelItem index={index} title={title} summary={summary} isComplete={Boolean(summary)} isAlwaysEditable>
      <Flex direction="column" gap="md">
        {description && (
          <Text fontSize="12.5px" color="ink.muted">
            {description}
          </Text>
        )}
        {children}
      </Flex>
    </AccordionPanelItem>
  )
}
