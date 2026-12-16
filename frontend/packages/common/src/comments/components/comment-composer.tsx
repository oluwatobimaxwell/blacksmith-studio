import { AtSign, Paperclip, Smile } from 'lucide-react'
import { Box, Textarea } from '@chakra-ui/react'
import { Button, Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import { MentionPicker } from '../../mention-picker'
import type { CommentComposerVM } from '../hooks'

interface CommentComposerProps {
  composer: CommentComposerVM
  onCancel?: () => void
}

const PLACEHOLDER = 'Add a comment. Use @mention to get a quick reply from a teammate.'

export function CommentComposer({ composer, onCancel }: CommentComposerProps) {
  const {
    textareaRef,
    draft,
    mention,
    agents,
    isDisabled,
    isSending,
    canSubmit,
    onChange,
    onSelect,
    onKeyDown,
    onSubmit,
    triggerMentionAtCursor,
    insertMention,
    dismissMention,
  } = composer

  return (
    <Box position="relative">
      {mention && (
        <Box position="absolute" bottom="100%" left="md" mb="xs" zIndex={3}>
          <MentionPicker query={mention.query} agents={agents} onPick={insertMention} onDismiss={dismissMention} />
        </Box>
      )}
      <Box bg="surface.subtle" borderRadius="lg" px="md" pt="md" pb="sm" opacity={isDisabled ? 0.7 : 1}>
        <Textarea
          ref={textareaRef}
          value={draft}
          onChange={onChange}
          onSelect={onSelect}
          onClick={onSelect}
          onKeyUp={onSelect}
          onKeyDown={onKeyDown}
          placeholder={PLACEHOLDER}
          rows={2}
          variant="unstyled"
          resize="none"
          fontSize="14px"
          lineHeight="1.55"
          minH="56px"
          maxH="240px"
          p={0}
          color="ink"
          _placeholder={{ color: 'ink.faint' }}
          disabled={isDisabled}
        />
        <Flex align="center" justify="space-between" mt="sm">
          <Flex align="center" gap="xs" color="ink.faint">
            <ToolbarIconButton
              label="Use @mention to get a quick reply from a teammate"
              onClick={triggerMentionAtCursor}
              isDisabled={isDisabled}
            >
              <AtSign size={16} aria-hidden />
            </ToolbarIconButton>
            <ToolbarIconButton label="Attach a file" isDisabled>
              <Paperclip size={16} aria-hidden />
            </ToolbarIconButton>
            <ToolbarIconButton label="Add an emoji" isDisabled>
              <Smile size={16} aria-hidden />
            </ToolbarIconButton>
            <Text as="span" fontSize="11px" color="ink.faint" ml="xs">
              ⌘↵ to submit
            </Text>
          </Flex>
          <Flex align="center" gap="sm">
            {onCancel && (
              <Button variant="subtle" size="sm" onClick={onCancel} isDisabled={isSending}>
                Cancel
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              borderRadius="full"
              px="lg"
              onClick={onSubmit}
              isLoading={isSending}
              isDisabled={!canSubmit}
            >
              Submit
            </Button>
          </Flex>
        </Flex>
      </Box>
    </Box>
  )
}

interface ToolbarIconButtonProps {
  label: string
  onClick?: () => void
  isDisabled?: boolean
  children: React.ReactNode
}

function ToolbarIconButton({ label, onClick, isDisabled, children }: ToolbarIconButtonProps) {
  return (
    <Tooltip label={label} openDelay={400}>
      <IconButton
        aria-label={label}
        icon={children as never}
        size="sm"
        variant="ghost"
        color="ink.muted"
        onClick={onClick}
        isDisabled={isDisabled}
        _hover={{ color: 'ink', bg: 'surface.paper' }}
      />
    </Tooltip>
  )
}
