import { Box } from '@chakra-ui/react'
import { Maximize2 } from 'lucide-react'
import { IconButton, RichTextEditor, Tooltip } from '@blacksmith/ui-kit'
import { useDocumentRichField } from '../hooks/use-document-rich-field'
import { DocumentRichEditorModal } from './document-rich-editor-modal'
import { DocumentRichPreview } from './document-rich-preview'

interface DocumentRichFieldProps {
  value: string
  onChange: (markdown: string) => void
  /** Names it for a screen reader, and heads the big editor it opens into. */
  label: string
  /** Under the name in the big editor. */
  description?: string
  placeholder?: string
  isDisabled?: boolean
  minHeight?: string
  /** Kept to a short preview in place, written in the big editor it opens: for writing that would run long in a list. */
  isPreview?: boolean
}

/** Formatted writing in the document, kept in markdown: it reads as it will read, a toolbar comes up over selected
 *  text, and it opens into a big editor with the full toolbar when there is more to write. As a preview, only its first
 *  lines show in place, and it is written in the big editor. */
export function DocumentRichField({
  value,
  onChange,
  label,
  description,
  placeholder,
  isDisabled,
  minHeight = '28px',
  isPreview = false,
}: DocumentRichFieldProps) {
  const field = useDocumentRichField(value, onChange)
  const modal = field.expanded.isOpen && (
    <DocumentRichEditorModal
      isOpen
      onClose={field.expanded.onClose}
      title={label}
      description={description}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      isDisabled={isDisabled}
    />
  )
  if (isPreview) {
    return (
      <>
        <DocumentRichPreview value={value} label={label} placeholder={placeholder} onOpen={field.expanded.onOpen} />
        {modal}
      </>
    )
  }
  return (
    <Box role="group" position="relative" mx="-sm" aria-label={label}>
      <RichTextEditor
        ref={field.editor.ref}
        variant="plain"
        hideToolbar
        defaultMarkdown={value}
        onChange={field.editor.onChange}
        placeholder={placeholder}
        isDisabled={isDisabled}
        minHeight={minHeight}
      />
      <Tooltip label="Open in a bigger editor" placement="left">
        <IconButton
          aria-label={`Open ${label} in a bigger editor`}
          icon={<Maximize2 size={13} />}
          variant="ghost"
          size="xs"
          position="absolute"
          top="xs"
          right="xs"
          bg="surface.raised"
          boxShadow="sm"
          opacity={0}
          transition="opacity 120ms ease"
          _groupHover={{ opacity: 1 }}
          _focusVisible={{ opacity: 1 }}
          sx={{ '@media (hover: none)': { opacity: 1 } }}
          onClick={field.expanded.onOpen}
        />
      </Tooltip>
      {modal}
    </Box>
  )
}
