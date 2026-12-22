import { Lock, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import type { PreviewVariable, ResolvedVariable } from '@blacksmith/api'
import { ActionMenu, Badge, Button, CopyButton, IconButton, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '../../utils/format-relative-time'
import { VariableValue } from './variable-value'

interface Props {
  variable: PreviewVariable
  /** Beside it, when a list mixes kinds: "Backend", "Frontend". */
  badge?: string
  /** Beside its name: a word on it, such as which of two of the same name wins. */
  note?: string
  /** Makes the note a link: to the other variable of the same name. */
  onNoteClick?: () => void
  /** Shown but not in effect, such as a shared one an environment overrides. */
  isMuted?: boolean
  /** For a value with references: what its environment's deploys write, under it. */
  resolved?: ResolvedVariable
  /** Without these it is shown only, such as one an environment inherits and changes elsewhere. */
  onEdit?: (variable: PreviewVariable) => void
  onRemove?: (variable: PreviewVariable) => void
  /** In a page's own list: its words line up with the page's title. */
  isOnPage?: boolean
}

export function VariableRow({
  variable,
  badge,
  note,
  onNoteClick,
  isMuted = false,
  resolved,
  onEdit,
  onRemove,
  isOnPage = false,
}: Props) {
  return (
    <HStack
      role="group"
      spacing={{ base: 'sm', md: 'md' }}
      px={isOnPage ? 0 : { base: 'md', md: 'lg' }}
      py="6px"
      minH="44px"
      align="center"
      opacity={isMuted ? 0.55 : 1}
    >
      <HStack spacing="xs" minW={0} flex={{ base: 1, md: '0 0 38%' }}>
        <Text variant="mono" fontSize="12.5px" fontWeight={500} color="ink" noOfLines={1} title={variable.key}>
          {variable.key}
        </Text>
        {variable.is_secret && (
          <Box color="ink.faint" display="inline-flex" flexShrink={0} title="Sensitive">
            <Lock size={11} aria-label="Sensitive" />
          </Box>
        )}
        <Box
          opacity={0}
          _groupHover={{ opacity: 1 }}
          _focusWithin={{ opacity: 1 }}
          transition="opacity 120ms ease"
          flexShrink={0}
        >
          <CopyButton value={variable.key} label={`Copy ${variable.key}`} isQuiet />
        </Box>
        {note &&
          (onNoteClick ? (
            <Button variant="link" size="xs" fontWeight={400} color="ink.muted" onClick={onNoteClick} flexShrink={0}>
              {note}
            </Button>
          ) : (
            <Text fontSize="12px" color="ink.faint" noOfLines={1}>
              {note}
            </Text>
          ))}
      </HStack>
      <Box flex={1} minW={0} display={{ base: 'none', md: 'block' }}>
        <VariableValue value={variable.value} isSecret={variable.is_secret} resolved={resolved} />
      </Box>
      {badge && (
        <Badge intent="neutral" size="sm" flexShrink={0}>
          {badge}
        </Badge>
      )}
      <Text
        fontSize="11.5px"
        color="ink.faint"
        textAlign="right"
        flexShrink={0}
        display={{ base: 'none', lg: 'block' }}
        title={`Updated ${formatRelativeTime(variable.updated_at)}`}
      >
        {formatRelativeTime(variable.updated_at)}
      </Text>
      {onEdit && onRemove ? (
        <ActionMenu
          placement="bottom-end"
          trigger={
            <IconButton
              aria-label={`Actions for ${variable.key}`}
              size="xs"
              variant="ghost"
              icon={<MoreHorizontal size={16} aria-hidden />}
              color="ink.faint"
              _hover={{ color: 'ink.muted' }}
            />
          }
          items={[
            { icon: <Pencil size={13} aria-hidden />, label: 'Edit', onClick: () => onEdit(variable) },
            { divider: true },
            {
              icon: <Trash2 size={13} aria-hidden />,
              label: 'Remove',
              onClick: () => onRemove(variable),
              isDanger: true,
            },
          ]}
          listProps={{ minW: '160px' }}
        />
      ) : (
        // Where the menu would be, so a list mixing both keeps its columns.
        <Box w="24px" flexShrink={0} />
      )}
    </HStack>
  )
}
