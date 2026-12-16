import { useState, type ReactNode } from 'react'
import { Bold, Code, Italic, Link2, Strikethrough } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { type Editor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import { Flex } from '../../atoms/flex'
import { IconButton } from '../../atoms/icon-button'
import { Input } from '../../atoms/input'
import { Tooltip } from '../../atoms/tooltip'

interface RichBubbleMenuProps {
  editor: Editor | null
}

/** Floating selection menu — appears when text is selected. Inline
 *  marks (B/I/S/code) and link editing live here. */
export function RichBubbleMenu({ editor }: RichBubbleMenuProps) {
  const [linkMode, setLinkMode] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')

  if (!editor) return null

  const openLink = () => {
    const current = editor.getAttributes('link').href ?? ''
    setLinkUrl(current)
    setLinkMode(true)
  }

  const applyLink = () => {
    const href = linkUrl.trim()
    if (!href) {
      editor.chain().focus().unsetLink().run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    }
    setLinkMode(false)
    setLinkUrl('')
  }

  const clearLink = () => {
    editor.chain().focus().unsetLink().run()
    setLinkMode(false)
    setLinkUrl('')
  }

  return (
    <BubbleMenu editor={editor} options={{ offset: 8, placement: 'top' }}>
      <Flex
        align="center"
        gap="sm"
        px="sm"
        py="xs"
        bg="surface.paper"
        border="1px solid"
        borderColor="border"
        borderRadius="md"
        boxShadow="md"
      >
        {linkMode ? (
          <Flex align="center" gap="sm">
            <Input
              autoFocus
              size="xs"
              w="220px"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="Paste link…"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  applyLink()
                }
                if (e.key === 'Escape') {
                  e.preventDefault()
                  setLinkMode(false)
                  setLinkUrl('')
                }
              }}
            />
            {editor.isActive('link') && (
              <Tooltip label="Remove link" openDelay={400}>
                <IconButton
                  aria-label="Remove link"
                  size="xs"
                  variant="ghost"
                  icon={<Link2 size={14} aria-hidden />}
                  color="danger"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={clearLink}
                />
              </Tooltip>
            )}
          </Flex>
        ) : (
          <>
            <Mark
              label="Bold"
              icon={<Bold size={14} aria-hidden />}
              isActive={editor.isActive('bold')}
              onClick={() => editor.chain().focus().toggleBold().run()}
            />
            <Mark
              label="Italic"
              icon={<Italic size={14} aria-hidden />}
              isActive={editor.isActive('italic')}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            />
            <Mark
              label="Strikethrough"
              icon={<Strikethrough size={14} aria-hidden />}
              isActive={editor.isActive('strike')}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            />
            <Box w="1px" h="14px" bg="border.subtle" mx="sm" />
            <Mark
              label="Code"
              icon={<Code size={14} aria-hidden />}
              isActive={editor.isActive('code')}
              onClick={() => editor.chain().focus().toggleCode().run()}
            />
            <Mark
              label={editor.isActive('link') ? 'Edit link' : 'Add link'}
              icon={<Link2 size={14} aria-hidden />}
              isActive={editor.isActive('link')}
              onClick={openLink}
            />
          </>
        )}
      </Flex>
    </BubbleMenu>
  )
}

interface MarkProps {
  label: string
  icon: ReactNode
  isActive: boolean
  onClick: () => void
}

function Mark({ label, icon, isActive, onClick }: MarkProps) {
  return (
    <Tooltip label={label} openDelay={400}>
      <IconButton
        aria-label={label}
        size="xs"
        variant="ghost"
        icon={icon as never}
        color={isActive ? 'ink' : 'ink.muted'}
        bg={isActive ? 'surface.subtle' : 'transparent'}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
        _hover={{ bg: 'surface.subtle', color: 'ink' }}
      />
    </Tooltip>
  )
}
