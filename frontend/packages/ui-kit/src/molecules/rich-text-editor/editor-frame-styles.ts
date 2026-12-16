import type { BoxProps, FlexProps } from '@chakra-ui/react'
import { HINT_PLACEHOLDER } from '../../theme/utils/hint-placeholder'

const EMPTY_LINE = '& .rich-prose p.is-editor-empty:first-of-type::before'

/** How the editor sits: `boxed` reads as a form input; `plain` is writing on the page itself, with only a faint wash
 *  on hover; `bare` is the page itself, no wash and no inset, lined up with what sits above it; `fill` takes the whole
 *  of its container, edge to edge, as a full-size editor does. */
export type RichTextEditorVariant = 'boxed' | 'plain' | 'bare' | 'fill'

interface FrameArgs {
  variant: RichTextEditorVariant
  isInvalid?: boolean
  isDisabled?: boolean
  /** The writing area's own bounds, for the variants that are not filling a container. */
  minHeight?: string | number
  maxHeight?: string | number
}

function proseBounds(minHeight: FrameArgs['minHeight'], maxHeight: FrameArgs['maxHeight']): BoxProps['sx'] {
  return { '& .rich-prose': { minHeight, ...(maxHeight ? { maxHeight, overflowY: 'auto' as const } : null) } }
}

/** The frame around the editor, the padding of its writing area, and its toolbar's, for each way it sits. */
export function editorFrameStyles({ variant, isInvalid, isDisabled, minHeight, maxHeight }: FrameArgs): {
  frame: BoxProps
  body: BoxProps
  toolbarPx: FlexProps['px']
} {
  if (variant === 'fill') {
    return {
      frame: { h: 'full', display: 'flex', flexDirection: 'column', bg: 'transparent' },
      body: {
        flex: 1,
        minH: 0,
        overflowY: 'auto',
        px: { base: 'md', md: 'xl' },
        py: 'lg',
        // The writing area is the whole of what is left, so a click anywhere in it writes.
        sx: {
          '& > div': { minHeight: '100%', display: 'flex', flexDirection: 'column' },
          '& .rich-prose': { minHeight: '100%', flex: 1 },
          [EMPTY_LINE]: HINT_PLACEHOLDER,
        },
      },
      toolbarPx: { base: 'md', md: 'xl' },
    }
  }
  if (variant === 'bare') {
    return {
      frame: { bg: 'transparent' },
      body: { sx: { ...proseBounds(minHeight, maxHeight), [EMPTY_LINE]: HINT_PLACEHOLDER } },
      toolbarPx: 0,
    }
  }
  const isPlain = variant === 'plain'
  return {
    frame: {
      borderRadius: 'md',
      border: '1px solid',
      // The kit input's own border, focus and error, so it reads as one of them in a form.
      borderColor: isInvalid ? 'danger' : isPlain ? 'transparent' : 'border',
      boxShadow: isInvalid ? '0 0 0 3px rgba(220, 38, 38, 0.18)' : undefined,
      bg: isPlain ? 'transparent' : 'surface.paper',
      transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
      _hover: isInvalid || isDisabled ? undefined : isPlain ? { bg: 'surface.subtle' } : { borderColor: 'slate.300' },
      _focusWithin: isInvalid
        ? undefined
        : isPlain
          ? { bg: 'transparent' }
          : { borderColor: 'accent', boxShadow: 'focus' },
      opacity: isDisabled && !isPlain ? 0.7 : 1,
    },
    body: {
      px: isPlain ? 'sm' : 'md',
      py: isPlain ? 'xs' : 'md',
      // Writing on the page has no box to say it is empty, so its placeholder says so itself.
      sx: { ...proseBounds(minHeight, maxHeight), ...(isPlain ? { [EMPTY_LINE]: HINT_PLACEHOLDER } : null) },
    },
    toolbarPx: 'sm',
  }
}
