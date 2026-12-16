import { Box, Center } from '@chakra-ui/react'
import { Spinner } from '@blacksmith/ui-kit'
import type { SketchState } from '../../hooks/use-sketch'
import { sketchStroke } from '../../utils/sketch'
import { SketchLabelInput } from './sketch-label-input'
import { SketchMark } from './sketch-mark'

/** The screenshot at the size that fits, with the marks over it in its own pixels, where the pointer draws. */
export function SketchStage({ src, sketch }: { src: string; sketch: SketchState }) {
  return (
    <Center flex={1} minH={0} p="md" bg="surface.subtle" overflow="hidden">
      {!sketch.size ? (
        <Spinner />
      ) : (
        <Box position="relative" lineHeight={0} boxShadow="md">
          <Box
            as="img"
            src={src}
            alt="Screenshot"
            display="block"
            maxW="full"
            maxH="calc(86vh - 150px)"
            draggable={false}
          />
          <Box
            as="svg"
            ref={sketch.stage}
            aria-label="Screenshot to draw on"
            viewBox={`0 0 ${sketch.size.width} ${sketch.size.height}`}
            preserveAspectRatio="none"
            position="absolute"
            inset={0}
            w="full"
            h="full"
            cursor={sketch.tool === 'text' ? 'text' : 'crosshair'}
            sx={{ touchAction: 'none' }}
            onPointerDown={sketch.onPointerDown}
            onPointerMove={sketch.onPointerMove}
            onPointerUp={sketch.onPointerUp}
          >
            {sketch.shapes.map((shape) => (
              <SketchMark key={shape.id} shape={shape} stroke={sketchStroke(sketch.size!.width)} />
            ))}
          </Box>
          <SketchLabelInput sketch={sketch} />
        </Box>
      )}
    </Center>
  )
}
