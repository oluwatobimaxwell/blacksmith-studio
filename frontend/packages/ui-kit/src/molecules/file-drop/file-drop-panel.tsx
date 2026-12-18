import { Flex } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Upload } from 'lucide-react'
import { Text } from '../../atoms/text'
import { FileDropZone } from './file-drop-zone'
import { FilePickButton } from './file-pick-button'

export interface FileDropPanelProps {
  onFiles: (files: File[]) => void
  /** As `<input accept>` takes it. */
  accept?: string
  multiple?: boolean
  isDisabled?: boolean
  /** Shown while files are dragged over it: "Drop to add". */
  dropLabel: string
  /** At its top; an upload arrow by default. */
  icon?: ReactNode
  /** A bold line over the hint, where the panel says what it is for. */
  title?: ReactNode
  /** "Drop a file here, or". */
  hint: ReactNode
  /** The button's words, and its input's name: "Choose a file". */
  pickLabel: string
}

/** A dashed panel to drop files on, or to choose them with its button. */
export function FileDropPanel({
  onFiles,
  accept,
  multiple,
  isDisabled,
  dropLabel,
  icon,
  title,
  hint,
  pickLabel,
}: FileDropPanelProps) {
  return (
    <FileDropZone onFiles={onFiles} accept={accept} isDisabled={isDisabled} label={dropLabel} borderRadius="lg">
      <Flex
        direction="column"
        align="center"
        gap="sm"
        py="xl"
        px="lg"
        borderWidth="1px"
        borderStyle="dashed"
        borderColor="border"
        borderRadius="lg"
        textAlign="center"
      >
        {icon ?? (
          <Flex color="ink.faint">
            <Upload size={22} aria-hidden />
          </Flex>
        )}
        {title && (
          <Text fontWeight={600} color="ink">
            {title}
          </Text>
        )}
        <Text fontSize="13.5px" color="ink.muted">
          {hint}
        </Text>
        <FilePickButton
          variant="secondary"
          size="sm"
          onFiles={onFiles}
          accept={accept}
          multiple={multiple}
          inputLabel={pickLabel}
          isDisabled={isDisabled}
        >
          {pickLabel}
        </FilePickButton>
      </Flex>
    </FileDropZone>
  )
}
