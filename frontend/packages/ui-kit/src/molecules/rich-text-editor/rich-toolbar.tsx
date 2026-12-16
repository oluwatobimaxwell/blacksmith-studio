import { type ReactNode } from 'react'
import { Code2, Heading1, Heading2, Heading3, List, ListChecks, ListOrdered, Quote, Redo2, Undo2 } from 'lucide-react'
import { Box, type FlexProps } from '@chakra-ui/react'
import { type Editor } from '@tiptap/react'
import { Flex } from '../../atoms/flex'
import { IconButton } from '../../atoms/icon-button'
import { Tooltip } from '../../atoms/tooltip'

interface RichToolbarProps {
  editor: Editor | null
  /** Its side padding, so it lines up with the writing under it. */
  px?: FlexProps['px']
}

/** Block-level toolbar — headings, lists, task list, quote, code
 *  block, undo/redo. Inline marks live in the selection bubble menu. */
export function RichToolbar({ editor, px = 'sm' }: RichToolbarProps) {
  // A torn-down editor still renders once as its field unmounts, and asking it what it can do then throws.
  if (!editor || editor.isDestroyed) return null

  return (
    <Flex
      align="center"
      gap="sm"
      px={px}
      py="sm"
      borderBottom="1px solid"
      borderColor="border.subtle"
      bg="surface.canvas"
      flexWrap="wrap"
    >
      <Group>
        <ToolbarBtn
          label="Heading 1"
          icon={<Heading1 size={14} aria-hidden />}
          isActive={editor.isActive('heading', { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        />
        <ToolbarBtn
          label="Heading 2"
          icon={<Heading2 size={14} aria-hidden />}
          isActive={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        />
        <ToolbarBtn
          label="Heading 3"
          icon={<Heading3 size={14} aria-hidden />}
          isActive={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        />
      </Group>

      <Divider />

      <Group>
        <ToolbarBtn
          label="Bulleted list"
          icon={<List size={14} aria-hidden />}
          isActive={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarBtn
          label="Numbered list"
          icon={<ListOrdered size={14} aria-hidden />}
          isActive={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <ToolbarBtn
          label="Task list"
          icon={<ListChecks size={14} aria-hidden />}
          isActive={editor.isActive('taskList')}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        />
      </Group>

      <Divider />

      <Group>
        <ToolbarBtn
          label="Quote"
          icon={<Quote size={14} aria-hidden />}
          isActive={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />
        <ToolbarBtn
          label="Code block"
          icon={<Code2 size={14} aria-hidden />}
          isActive={editor.isActive('codeBlock')}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        />
      </Group>

      <Box ml="auto" />

      <Group>
        <ToolbarBtn
          label="Undo"
          icon={<Undo2 size={14} aria-hidden />}
          isDisabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        />
        <ToolbarBtn
          label="Redo"
          icon={<Redo2 size={14} aria-hidden />}
          isDisabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        />
      </Group>
    </Flex>
  )
}

function Group({ children }: { children: ReactNode }) {
  return (
    <Flex align="center" gap="sm">
      {children}
    </Flex>
  )
}

function Divider() {
  return <Box w="1px" h="16px" bg="border.subtle" mx="sm" />
}

interface ToolbarBtnProps {
  label: string
  icon: ReactNode
  isActive?: boolean
  isDisabled?: boolean
  onClick: () => void
}

function ToolbarBtn({ label, icon, isActive, isDisabled, onClick }: ToolbarBtnProps) {
  return (
    <Tooltip label={label} openDelay={400}>
      <IconButton
        aria-label={label}
        icon={icon as never}
        size="xs"
        variant="ghost"
        color={isActive ? 'ink' : 'ink.muted'}
        bg={isActive ? 'surface.subtle' : 'transparent'}
        isDisabled={isDisabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
        _hover={{ bg: 'surface.subtle', color: 'ink' }}
      />
    </Tooltip>
  )
}
