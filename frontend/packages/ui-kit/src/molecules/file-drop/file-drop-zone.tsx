import { Box, type BoxProps } from '@chakra-ui/react'
import { useFileDrop, type UseFileDropOptions } from './hooks'
import { DropOverlay } from './drop-overlay'

export interface FileDropZoneProps extends UseFileDropOptions, Omit<BoxProps, keyof UseFileDropOptions | 'onDrop'> {
  /** What dropping does, shown while files are dragged over it. */
  label: string
}

/** An area files can be dropped onto, wherever they land inside it. It looks like its children until a file is dragged
 *  over it. */
export function FileDropZone({
  onFiles,
  onReject,
  accept,
  isDisabled,
  label,
  children,
  borderRadius = 'xl',
  ...rest
}: FileDropZoneProps) {
  const { isDragging, dropHandlers } = useFileDrop({ onFiles, onReject, accept, isDisabled })
  return (
    <Box
      position="relative"
      borderRadius={borderRadius}
      data-dragging={isDragging || undefined}
      {...dropHandlers}
      {...rest}
    >
      {children}
      {isDragging && <DropOverlay label={label} borderRadius={borderRadius} />}
    </Box>
  )
}
