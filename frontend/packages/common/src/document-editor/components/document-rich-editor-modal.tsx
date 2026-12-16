import { useState } from 'react'
import { Box } from '@chakra-ui/react'
import { Button, Flex, ModalShell, RichTextEditor, Text, useMarkdownValue } from '@blacksmith/ui-kit'

interface DocumentRichEditorModalProps {
  isOpen: boolean
  onClose: () => void
  /** What is being written: the section's name. */
  title: string
  description?: string
  value: string
  onChange: (markdown: string) => void
  placeholder?: string
  isDisabled?: boolean
}

/** Room to write: one field of the document opened over the page, the editor filling all of it under a full-width
 *  formatting toolbar, and the whole screen on request. What is written here is written in the document. */
export function DocumentRichEditorModal({
  isOpen,
  onClose,
  title,
  description,
  value,
  onChange,
  placeholder,
  isDisabled,
}: DocumentRichEditorModalProps) {
  const [isFullScreen, setIsFullScreen] = useState(false)
  const editor = useMarkdownValue(value, onChange)
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      height="86vh"
      isFullScreen={isFullScreen}
      onToggleFullScreen={() => setIsFullScreen((on) => !on)}
    >
      <Flex direction="column" h="full" bg="surface.canvas">
        <Box
          px={{ base: 'md', md: 'xl' }}
          py="md"
          pr="xxxl"
          borderBottom="1px solid"
          borderColor="border.subtle"
          flexShrink={0}
        >
          <Text fontSize="15px" fontWeight={600} color="ink">
            {title}
          </Text>
          {description && (
            <Text fontSize="13px" color="ink.muted" mt="xs">
              {description}
            </Text>
          )}
        </Box>
        <Box flex={1} minH={0}>
          <RichTextEditor
            ref={editor.ref}
            variant="fill"
            defaultMarkdown={value}
            onChange={editor.onChange}
            placeholder={placeholder}
            isDisabled={isDisabled}
            autoFocus
          />
        </Box>
        <Flex
          justify="flex-end"
          px={{ base: 'md', md: 'xl' }}
          py="sm"
          borderTop="1px solid"
          borderColor="border.subtle"
          flexShrink={0}
        >
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </Flex>
      </Flex>
    </ModalShell>
  )
}
