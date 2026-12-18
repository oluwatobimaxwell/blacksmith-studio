import { Box } from '@chakra-ui/react'
import type { ComposerAttach } from '@blacksmith/ui-kit'
import { UPLOAD_KINDS } from '../utils/upload-kinds'
import { PlusMenuRow } from './plus-menu-row'

interface Props {
  attach: ComposerAttach
  /** Before the file picker opens: the menu shuts. */
  onPicked: () => void
}

/** The kinds of file to upload, each opening the file picker on its own formats. */
export function UploadKindsPanel({ attach, onPicked }: Props) {
  return (
    <Box p="xs" role="menu" aria-label="Add files or photos">
      {UPLOAD_KINDS.map((kind) => {
        const Icon = kind.icon
        return (
          <PlusMenuRow
            key={kind.id}
            icon={<Icon size={15} aria-hidden />}
            label={kind.label}
            detail={kind.detail}
            isDisabled={attach.isDisabled}
            onClick={() => {
              onPicked()
              attach.open(kind.accept)
            }}
          />
        )
      })}
    </Box>
  )
}
