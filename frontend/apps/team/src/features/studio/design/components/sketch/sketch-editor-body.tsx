import { Button, Flex, Heading, Text } from '@blacksmith/ui-kit'
import { useSketch } from '../../hooks/use-sketch'
import type { SketchEditorProps } from './sketch-editor'
import { SketchStage } from './sketch-stage'
import { SketchToolbar } from './sketch-toolbar'

/** The editor once it has a screenshot: the tools, the screenshot to draw on, and keeping or dropping the drawing. */
export function SketchEditorBody({ src, initial, isSaving, onCancel, onDone }: SketchEditorProps & { src: string }) {
  const sketch = useSketch({ src, initial })
  return (
    <Flex direction="column" h="full" onKeyDown={sketch.onKeyDown}>
      <Flex direction="column" gap="sm" px="lg" pt="md" pb="sm" borderBottom="1px solid" borderColor="border.subtle">
        <Heading size="sm" color="ink">
          Draw on the screenshot
        </Heading>
        <SketchToolbar sketch={sketch} />
      </Flex>
      <SketchStage src={src} sketch={sketch} />
      <Flex align="center" gap="sm" px="lg" py="sm" borderTop="1px solid" borderColor="border.subtle">
        <Text fontSize="12px" color="ink.faint" mr="auto">
          Drag to draw. With Text, click where the label goes.
        </Text>
        <Button variant="subtle" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant="primary"
          isLoading={isSaving}
          isDisabled={!sketch.sketch}
          onClick={() => sketch.sketch && onDone(sketch.sketch)}
        >
          Done
        </Button>
      </Flex>
    </Flex>
  )
}
