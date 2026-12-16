import { Input } from '@blacksmith/ui-kit'
import type { SketchState } from '../../hooks/use-sketch'
import { percentOf } from '../../utils/sketch'

/** Typing a label where it was placed on the screenshot: Enter keeps it, Escape drops it. */
export function SketchLabelInput({ sketch }: { sketch: SketchState }) {
  if (!sketch.typing || !sketch.size) return null
  return (
    <Input
      autoFocus
      aria-label="Label"
      placeholder="Type a label"
      size="sm"
      position="absolute"
      left={percentOf(sketch.typing.at.x, sketch.size.width)}
      top={percentOf(sketch.typing.at.y, sketch.size.height)}
      w="220px"
      bg="surface.paper"
      value={sketch.typing.text}
      onChange={(event) => sketch.setTypingText(event.target.value)}
      onBlur={sketch.commitText}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Enter') sketch.commitText()
        if (event.key === 'Escape') sketch.cancelText()
      }}
    />
  )
}
