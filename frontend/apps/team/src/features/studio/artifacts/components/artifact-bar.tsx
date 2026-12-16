import type { ReactNode } from 'react'
import { MessageSquarePlus, X } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import { SUB_BAR_HEIGHT } from '@/shared/components/studio-frame'

interface Props {
  title: string
  icon?: ReactNode
  /** Puts it in the composer; left out until it is read. */
  onAdd?: () => void
  /** Closes it, back to picking one; left out with none open. */
  onClose?: () => void
  /** Where saving the open artifact is, before its actions. */
  status?: ReactNode
  /** At the bar's end, such as bringing the list back. */
  end?: ReactNode
}

/** Over the artifact open in the Artifacts tab: what it is, where saving it is, adding it to the chat, and closing
 *  it. */
export function ArtifactBar({ title, icon, status, onAdd, onClose, end }: Props) {
  return (
    <Flex
      h={SUB_BAR_HEIGHT}
      flexShrink={0}
      align="center"
      gap="sm"
      px="md"
      borderBottom="1px solid"
      borderColor="border.subtle"
    >
      {icon && (
        <Box color="ink.subtle" display="flex">
          {icon}
        </Box>
      )}
      <Text as="span" fontSize="13px" fontWeight={600} color="ink" noOfLines={1} flex={1} minW={0}>
        {title}
      </Text>
      {status}
      {onAdd && (
        <Button
          size="xs"
          variant="soft"
          leftIcon={<MessageSquarePlus size={13} aria-hidden />}
          onClick={onAdd}
          flexShrink={0}
        >
          Add to chat
        </Button>
      )}
      {onClose && (
        <Tooltip label={`Close the ${ARTIFACT_WORDS.doc}`} openDelay={300}>
          <IconButton
            aria-label={`Close the ${ARTIFACT_WORDS.doc}`}
            size="xs"
            variant="ghost"
            color="ink.faint"
            _hover={{ color: 'ink' }}
            icon={<X size={14} aria-hidden />}
            onClick={onClose}
          />
        </Tooltip>
      )}
      {end}
    </Flex>
  )
}
