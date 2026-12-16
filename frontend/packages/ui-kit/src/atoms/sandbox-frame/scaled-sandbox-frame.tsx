import { Box } from '@chakra-ui/react'
import { forwardRef } from 'react'
import { CANVAS_DESIGN_WIDTH } from './constants'
import { SandboxFrame } from './sandbox-frame'

export interface ScaledSandboxFrameProps {
  html: string
  title: string
  /** The document's own reported height, in its own unscaled pixels. */
  naturalHeight: number
  scale: number
  /** The width this document was authored against. Defaults to
   *  `CANVAS_DESIGN_WIDTH`. */
  designWidth?: number
  /** See `SandboxFrameProps.allowScroll`. */
  allowScroll?: boolean
}

/**
 * A `SandboxFrame` laid out at its design width and shrunk by a CSS
 * transform rather than by narrowing the iframe itself.
 *
 * A transform is used because the document inside must always render
 * at the layout it was authored for — resizing the iframe to a
 * narrower width would make the document reflow, so the miniature
 * would show a different arrangement than the full-size view instead
 * of a smaller copy of the same one. That matters more for an
 * interface than for a diagram: a responsive layout given a narrow
 * frame would collapse to its mobile breakpoint, which is a different
 * design, not a preview of this one.
 *
 * `position: absolute` takes this out of flow on purpose: the
 * transform does not change the space an element reserves in the
 * page, so if this participated in layout at its full design ×
 * natural size, callers would need to fight that reserved space to get
 * the scaled footprint they actually want. Callers size their own
 * `position: relative` container to `designWidth * scale` ×
 * `naturalHeight * scale` — the true scaled footprint — and this fills
 * exactly that box.
 */
export const ScaledSandboxFrame = forwardRef<HTMLIFrameElement, ScaledSandboxFrameProps>(function ScaledSandboxFrame(
  { html, title, naturalHeight, scale, designWidth = CANVAS_DESIGN_WIDTH, allowScroll },
  ref,
) {
  return (
    // Sizing and transform go through `style`, not style props: `scale`
    // is a continuous ResizeObserver value, and a Chakra prop would
    // serialise a new emotion class into the stylesheet for every
    // sub-pixel width — hundreds of permanent rules from one window
    // drag, none of them ever collected.
    <Box
      position="absolute"
      top={0}
      left={0}
      style={{
        width: `${designWidth}px`,
        height: `${naturalHeight}px`,
        transform: `scale(${scale})`,
        transformOrigin: 'top left',
      }}
    >
      <SandboxFrame ref={ref} html={html} title={title} allowScroll={allowScroll} />
    </Box>
  )
})
