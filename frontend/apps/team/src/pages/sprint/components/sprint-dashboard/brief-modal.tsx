import { Box } from '@chakra-ui/react'
import { Flex, Heading, Markdown, ModalShell, Text } from '@blacksmith/ui-kit'

interface BriefModalProps {
  isOpen: boolean
  onClose: () => void
  /** The sprint's one-line goal, shown as the anchor above the body. */
  goal: string
  brief: string
  /** The EM's note for the week. Rendered after the brief, quoted, so
   *  her timely aside stays distinct from the standing document. */
  emNote?: string | null
}

/**
 * The sprint brief, given a reading surface of its own.
 *
 * It used to expand inline in the ledger. Real briefs run 2,800–4,200
 * characters, so opening one pushed Team, Latest and everything under
 * it a screen and a half down — the ledger stopped being a page you
 * could scan and became a document with a page stapled into the
 * middle. A modal leaves the ledger where it was and gives the brief a
 * measured column, which is what a 4,000-character document wants
 * anyway.
 */
export function BriefModal({ isOpen, onClose, goal, brief, emNote }: BriefModalProps) {
  const note = emNote?.trim()

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} maxW="720px" height="78vh">
      <Flex direction="column" h="full">
        <Box px={{ base: 'lg', md: 'xl' }} pt="xl" pb="lg">
          <Flex direction="column" gap="sm">
            <Text as="span" fontSize="13px" color="ink.muted">
              Sprint brief
            </Text>
            {goal && (
              <Heading as="h2" size="md" color="ink" fontWeight={600} letterSpacing="-0.015em" lineHeight="1.35">
                {goal}
              </Heading>
            )}
          </Flex>
        </Box>

        <Box
          flex={1}
          overflowY="auto"
          px={{ base: 'lg', md: 'xl' }}
          pb="xl"
          borderTop="1px solid"
          borderColor="border.subtle"
          pt="lg"
        >
          <Box fontSize="14.5px" color="ink.subtle" lineHeight="1.75" maxW="68ch">
            <Markdown>{brief}</Markdown>
          </Box>

          {note && (
            <Box maxW="68ch" pt="lg" mt="lg" borderTop="1px solid" borderColor="border.subtle">
              <Text fontSize="14px" fontStyle="italic" color="ink.muted" lineHeight="1.7">
                &ldquo;{note}&rdquo;
              </Text>
              <Text fontSize="12.5px" color="ink.faint" pt="xs">
                Your EM&rsquo;s note for this sprint
              </Text>
            </Box>
          )}
        </Box>
      </Flex>
    </ModalShell>
  )
}
