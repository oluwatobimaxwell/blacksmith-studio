import { Eraser, Redo2, Undo2 } from 'lucide-react'
import { Flex, IconButton, SegmentedControl, Tooltip } from '@blacksmith/ui-kit'
import type { SketchState } from '../../hooks/use-sketch'
import { SKETCH_TOOL_OPTIONS, type SketchTool } from '../../utils/sketch'
import { SketchColors } from './sketch-colors'

/** Above the screenshot: the tool, the colour, and undo, redo and clearing every mark. */
export function SketchToolbar({ sketch }: { sketch: SketchState }) {
  return (
    <Flex align="center" gap="md" wrap="wrap">
      <SegmentedControl<SketchTool>
        ariaLabel="Tool"
        size="sm"
        isFullWidth={false}
        options={SKETCH_TOOL_OPTIONS}
        value={sketch.tool}
        onChange={sketch.setTool}
      />
      <SketchColors value={sketch.color} onChange={sketch.setColor} />
      <Flex gap="2px" ml="auto">
        <Tooltip label="Undo (⌘Z)" openDelay={300}>
          <IconButton
            aria-label="Undo"
            icon={<Undo2 size={15} aria-hidden />}
            variant="ghost"
            size="sm"
            isDisabled={!sketch.canUndo}
            onClick={sketch.undo}
          />
        </Tooltip>
        <Tooltip label="Redo (⇧⌘Z)" openDelay={300}>
          <IconButton
            aria-label="Redo"
            icon={<Redo2 size={15} aria-hidden />}
            variant="ghost"
            size="sm"
            isDisabled={!sketch.canRedo}
            onClick={sketch.redo}
          />
        </Tooltip>
        <Tooltip label="Clear the drawing" openDelay={300}>
          <IconButton
            aria-label="Clear the drawing"
            icon={<Eraser size={15} aria-hidden />}
            variant="ghost"
            size="sm"
            isDisabled={!sketch.canUndo}
            onClick={sketch.clear}
          />
        </Tooltip>
      </Flex>
    </Flex>
  )
}
