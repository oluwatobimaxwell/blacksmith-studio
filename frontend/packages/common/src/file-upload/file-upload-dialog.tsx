import { VStack } from '@chakra-ui/react'
import { Upload } from 'lucide-react'
import { Button, Dialog, FileDropPanel, Flex } from '@blacksmith/ui-kit'
import { PickedFileRow } from './picked-file-row'
import { usePickedFiles } from './use-picked-files'

interface Props {
  isOpen: boolean
  onClose: () => void
  title: string
  description?: string
  /** Takes several files at once. One otherwise, a new pick replacing the last. */
  multiple?: boolean
  /** As `<input accept>` takes it. */
  accept?: string
  /** "Upload", "Replace file". */
  submitLabel?: string
  /** Sends the picked files; `onDone` hears true once they are in, and the dialog closes. */
  onUpload: (files: File[], onDone: (isIn: boolean) => void) => void
}

/** Picking files to upload, by dropping them or choosing them, seeing what is picked, and sending them together. */
export function FileUploadDialog({
  isOpen,
  onClose,
  title,
  description,
  multiple = false,
  accept,
  submitLabel = 'Upload',
  onUpload,
}: Props) {
  const picked = usePickedFiles({ multiple, onUpload, onDone: onClose })
  const close = () => {
    if (picked.isSending) return
    picked.clear()
    onClose()
  }
  const pickLabel = multiple ? 'Choose files' : 'Choose a file'

  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      title={title}
      description={description}
      icon={<Upload size={16} aria-hidden />}
      footer={
        <Flex gap="sm" justify="flex-end" w="full">
          <Button variant="ghost" onClick={close} isDisabled={picked.isSending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={picked.send}
            isLoading={picked.isSending}
            isDisabled={picked.files.length === 0}
          >
            {submitLabel}
          </Button>
        </Flex>
      }
    >
      <Flex direction="column" gap="md">
        <FileDropPanel
          onFiles={picked.add}
          accept={accept}
          multiple={multiple}
          isDisabled={picked.isSending}
          dropLabel="Drop to add"
          hint={multiple ? 'Drop files here, or' : 'Drop a file here, or'}
          pickLabel={pickLabel}
        />
        {picked.files.length > 0 && (
          <VStack as="ul" align="stretch" spacing="xs" listStyleType="none">
            {picked.files.map((file, index) => (
              <PickedFileRow
                key={`${file.name}-${index}`}
                file={file}
                onRemove={() => picked.remove(index)}
                isDisabled={picked.isSending}
              />
            ))}
          </VStack>
        )}
      </Flex>
    </Dialog>
  )
}
