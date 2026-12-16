import { ChevronDown, PenLine, Plus, Upload } from 'lucide-react'
import { ActionMenu, Button, useDisclosure } from '@blacksmith/ui-kit'
import { FileUploadDialog } from '../../../file-upload'
import type { DocsWriteChoice } from '../../types'
import { useDocWords } from '../../words'

interface Props {
  onNew: () => void
  /** Keeps uploaded files as docs; resolves true once they are in. With it, the button opens a menu: write one, or
   *  upload files. */
  onUpload?: (files: File[], onDone: (isIn: boolean) => void) => void
  isUploading?: boolean
  variant?: 'subtle' | 'primary'
  label?: string
  /** The button's size, smaller in a slim bar. */
  size?: 'xs' | 'sm' | 'md'
  /** What can be written, each its own item in the menu, in place of writing a doc with `onNew`. */
  writeChoices?: DocsWriteChoice[]
}

/** The one way to add a doc: write it, or one of `writeChoices`, or, where the page takes files, upload them. */
export function DocsActions({
  onNew,
  onUpload,
  isUploading = false,
  variant = 'subtle',
  label = 'New',
  size,
  writeChoices,
}: Props) {
  const words = useDocWords()
  const uploadDialog = useDisclosure()
  const writes = writeChoices ?? [
    { label: `Write ${words.aDoc}`, icon: <PenLine size={13} aria-hidden />, onClick: onNew },
  ]

  if (!onUpload && !writeChoices) {
    return (
      <Button variant={variant} size={size} leftIcon={<Plus size={14} aria-hidden />} onClick={onNew}>
        {label}
      </Button>
    )
  }

  return (
    <>
      <ActionMenu
        placement="bottom-end"
        trigger={
          <Button
            variant={variant}
            size={size}
            leftIcon={<Plus size={14} aria-hidden />}
            rightIcon={<ChevronDown size={14} aria-hidden />}
            isLoading={isUploading}
            loadingText="Uploading"
          >
            {label}
          </Button>
        }
        items={[
          ...writes,
          ...(onUpload
            ? [{ label: 'Upload files', icon: <Upload size={13} aria-hidden />, onClick: uploadDialog.onOpen }]
            : []),
        ]}
      />
      {onUpload && (
        <FileUploadDialog
          isOpen={uploadDialog.isOpen}
          onClose={uploadDialog.onClose}
          title="Upload files"
          description={`Each file becomes ${words.aDoc} of its own, kept as it is.`}
          multiple
          onUpload={onUpload}
        />
      )}
    </>
  )
}
