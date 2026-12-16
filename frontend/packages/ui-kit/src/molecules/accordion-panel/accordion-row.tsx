import type { ReactNode } from 'react'
import { AccordionButton, AccordionIcon, AccordionItem, AccordionPanel, Box, Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'

export interface AccordionRowProps {
  /** What the row is, always shown. */
  title: ReactNode
  /** Before the title: a badge, an icon, a status dot. */
  start?: ReactNode
  /** Under the title, folded or not. Plain text: the header is one button, and a link inside it would be a control
   *  inside a control. */
  summary?: ReactNode
  /** What opens under it. Drawn only while open, so a long list of folded rows costs nothing. */
  children: ReactNode
}

/**
 * One item of an `Accordion` as a plain row: hairlined from the next, no card, a chevron that turns as it opens. For
 * a list of things to read one at a time, such as advisories or log entries; `AccordionPanelItem` is the numbered
 * step of a form.
 */
export function AccordionRow({ title, start, summary, children }: AccordionRowProps) {
  return (
    <AccordionItem
      borderTopWidth={0}
      borderBottomWidth="1px"
      borderColor="border.subtle"
      _last={{ borderBottomWidth: 0 }}
    >
      {({ isExpanded }) => (
        <>
          <AccordionButton
            px={0}
            py="md"
            gap="sm"
            alignItems="flex-start"
            textAlign="left"
            _hover={{ bg: 'transparent' }}
          >
            {start && <Box flexShrink={0}>{start}</Box>}
            <Flex direction="column" flex={1} minW={0} gap="xs">
              <Text as="span" fontSize="14px" fontWeight={600} color="ink">
                {title}
              </Text>
              {summary && (
                <Text as="span" fontSize="12px" color="ink.muted">
                  {summary}
                </Text>
              )}
            </Flex>
            <AccordionIcon color="ink.faint" mt="2px" flexShrink={0} />
          </AccordionButton>
          <AccordionPanel px={0} pt={0} pb="md">
            {isExpanded && children}
          </AccordionPanel>
        </>
      )}
    </AccordionItem>
  )
}
