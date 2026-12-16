import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { useImagePreview } from '../hooks/use-image-preview'

interface Props {
  path: string
  src: string
}

/**
 * An image from the repository, on a checkerboard so its transparent parts
 * show as transparent: fitted to the pane, or at its own size when pressed,
 * with its size in pixels under it.
 */
export function ImagePreview({ path, src }: Props) {
  const view = useImagePreview()
  return (
    <Flex direction="column" align="center" justify="center" gap="sm" minH="full" p="lg">
      <Box
        as="button"
        type="button"
        onClick={view.toggleSize}
        aria-label={view.isActualSize ? 'Fit the image to the pane' : 'Show the image at its own size'}
        cursor={view.isActualSize ? 'zoom-out' : 'zoom-in'}
        borderRadius="md"
        overflow="hidden"
        border="1px solid"
        borderColor="border.subtle"
        boxShadow="sm"
        maxW={view.isActualSize ? 'none' : '100%'}
        bg="surface.paper"
        backgroundImage="conic-gradient(var(--chakra-colors-surface-subtle) 25%, transparent 0 50%, var(--chakra-colors-surface-subtle) 0 75%, transparent 0)"
        backgroundSize="16px 16px"
        _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      >
        <Box
          as="img"
          src={src}
          alt={path}
          display="block"
          maxW={view.isActualSize ? 'none' : '100%'}
          maxH={view.isActualSize ? 'none' : '60vh'}
          onLoad={view.onLoad}
        />
      </Box>
      {view.size && (
        <Text fontSize="11px" fontFamily="mono" color="ink.faint">
          {view.size.width} × {view.size.height}
          {view.isActualSize ? ' · actual size' : ''}
        </Text>
      )}
    </Flex>
  )
}
