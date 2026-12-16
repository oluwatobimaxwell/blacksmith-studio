import { Upload } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { FilePickButton, Text, useFileDrop } from '@blacksmith/ui-kit'
import type { UploadList } from './types'
import { UploadRow } from './upload-row'

interface Props {
  upload: UploadList
  /** What the file picker offers, as `<input accept>` takes it. */
  accept: string
  /** What may be added, in a line. */
  hint: string
}

/** Files picked or dropped go straight up; each is listed with its progress. */
export function UploadPicker({ upload, accept, hint }: Props) {
  const { isDragging, dropHandlers } = useFileDrop({ onFiles: upload.add })

  return (
    <Flex direction="column" gap="sm">
      <Flex
        direction="column"
        align="center"
        gap="xs"
        p="md"
        borderRadius="lg"
        border="1px dashed"
        borderColor={isDragging ? 'accent' : 'border'}
        bg={isDragging ? 'accent.soft' : 'transparent'}
        textAlign="center"
        {...dropHandlers}
      >
        <FilePickButton
          size="sm"
          variant="secondary"
          leftIcon={<Upload size={13} aria-hidden />}
          accept={accept}
          multiple
          inputLabel="Choose files"
          onFiles={upload.add}
        >
          Choose files
        </FilePickButton>
        <Text fontSize="11.5px" color="ink.faint">
          or drop them here. {hint}
        </Text>
      </Flex>
      {upload.items.map((item) => (
        <UploadRow
          key={item.key}
          item={item}
          onRetry={() => upload.retry(item.key)}
          onRemove={() => upload.remove(item.key)}
        />
      ))}
    </Flex>
  )
}
