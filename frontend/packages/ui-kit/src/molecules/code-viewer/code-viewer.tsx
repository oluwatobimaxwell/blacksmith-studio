import { Box, Flex, useClipboard, type BoxProps } from '@chakra-ui/react'
import { Check, Copy, X } from 'lucide-react'
import { memo, useState, type ReactNode } from 'react'
import { IconButton } from '../../atoms'
import { SegmentedControl } from '../segmented-control'
import { CodeLines } from './code-lines'
import { CodeViewerHeader } from './code-viewer-header'
import { useFocusLine } from './hooks/use-focus-line'
import { useLineSelection, type CodeLineRange } from './hooks/use-line-selection'
import { lineAt } from './line-at'
import type { CodeViewerPalette } from './prism-theme'
import './register-languages'

/**
 * What the viewer can highlight. Everything here is either bundled
 * with `prism-react-renderer` or registered by `./register-languages`
 * — the union and the grammars are kept in step deliberately, because
 * a language named here with no grammar behind it renders as plain
 * text with no complaint.
 */
export type CodeViewerView = 'code' | 'preview'

export type CodeViewerLanguage =
  | 'html'
  | 'css'
  | 'scss'
  | 'less'
  | 'javascript'
  | 'typescript'
  | 'jsx'
  | 'tsx'
  | 'json'
  | 'markdown'
  | 'yaml'
  | 'toml'
  | 'ini'
  | 'python'
  | 'ruby'
  | 'php'
  | 'go'
  | 'rust'
  | 'java'
  | 'kotlin'
  | 'swift'
  | 'c'
  | 'cpp'
  | 'sql'
  | 'graphql'
  | 'bash'
  | 'docker'
  | 'makefile'
  | 'nginx'
  | 'diff'
  | 'plain'

export interface CodeViewerProps extends Omit<BoxProps, 'children'> {
  code: string
  /** Defaults to `plain` — no highlighting, just monospaced text. */
  language?: CodeViewerLanguage
  /** Gutter with 1-based line numbers. On by default. */
  showLineNumbers?: boolean
  /** Copy-to-clipboard button, pinned top-right. On by default. */
  copyable?: boolean
  /** Caption above the code — a filename, a path, a label. A plain
   *  string is styled as mono caption text; pass a node to compose
   *  something richer, an icon beside the name for instance. */
  label?: ReactNode
  /** Wrap long lines instead of scrolling horizontally. Off by default:
   *  code is easier to read unwrapped, and wrapping misaligns the line
   *  numbers against the lines they label. */
  wrap?: boolean
  /** Which syntax colours to draw with. `muted` by default, which is
   *  right where code sits inside prose. Pass `vivid` where the code
   *  is the screen rather than an element on it. */
  palette?: CodeViewerPalette
  /** Shown in place of the source when there is none to show — a
   *  file the server refused, say. The frame stays: the header, the
   *  footer and the close control are as true of a file that cannot
   *  be rendered as of one that can, and dropping them leaves
   *  somebody looking at a message with no idea which file it is
   *  about. */
  emptyState?: ReactNode
  /** The file as it reads rather than as it is written — markdown
   *  rendered, say. Given one, the footer grows a Code/Preview
   *  switch. Omit for a file that has no second form, which is most
   *  of them. */
  preview?: ReactNode
  /** Which of the two opens first. `code` unless the rendered form
   *  is the point of the file. */
  defaultView?: CodeViewerView
  /** Strip along the bottom — a byte count, a link, a control. Sits
   *  outside the scrolling area, so it stays put while the code
   *  moves under it. */
  footer?: ReactNode
  /** Dismiss the viewer. Adds a close control beside the copy one.
   *  Omit where the code is part of the page rather than something
   *  that was opened — a snippet inside a document has nothing to
   *  close back to. */
  onClose?: () => void
  /** More controls for the header, before copy and close: an Edit button, say. */
  actions?: ReactNode
  /** A double-click on the code, with the line it landed on: to start editing there, say. */
  onCodeDoubleClick?: (line: number | undefined) => void
  /** Lines to mark as changed, 1-based: a soft ground behind them and a
   *  bar at the gutter, so the part of a file a change touched stands
   *  out from the rest. */
  markedLines?: ReadonlySet<number>
  /** A line to scroll into view and mark, 1-based: where a search result
   *  or a link points. */
  focusLine?: number
  /** The number the first line shows: a snippet cut from line 40 of a file counts from 40. */
  firstLineNumber?: number
  /** Lets lines be picked from the gutter, as on GitHub: press a number and drag for a run, shift-click to stretch
   *  it. What this returns opens under the picked lines; `close` lets them go. */
  lineWidget?: (range: CodeLineRange, close: () => void) => ReactNode
}

export type { CodeLineRange }

/**
 * Read-only source display: syntax highlighting, line numbers, copy.
 *
 * Highlighting comes from `prism-react-renderer`, which tokenises
 * synchronously and hands back an array rather than a blob of HTML.
 * That matters twice over: there is no async "unhighlighted flash" to
 * design around, and because we render the tokens ourselves the colours
 * come from the kit's own palette instead of a vendored CSS theme (see
 * `./prism-theme.ts`).
 *
 * Read-only on purpose. This is for showing code, not editing it —
 * an editor is a categorically bigger dependency and a different
 * component.
 */
function CodeViewerImpl({
  code,
  language = 'plain',
  showLineNumbers = true,
  copyable = true,
  label,
  wrap = false,
  palette = 'muted',
  emptyState,
  preview,
  defaultView = 'code',
  footer,
  onClose,
  actions: extraActions,
  onCodeDoubleClick,
  markedLines,
  firstLineNumber = 1,
  lineWidget,
  focusLine,
  ...boxProps
}: CodeViewerProps) {
  const { hasCopied, onCopy } = useClipboard(code)
  const [view, setView] = useState<CodeViewerView>(defaultView)
  const picking = useLineSelection(code, firstLineNumber)
  const scrollRef = useFocusLine(focusLine, code)

  // Guarded on `preview` rather than on the state alone: a caller
  // that swaps to a file with no rendered form would otherwise keep
  // showing a preview that is no longer there.
  const isPreviewing = !!preview && view === 'preview'

  // Built once so the header and the floating fallback render the
  // same controls rather than two copies that drift.
  const actionCount = (copyable ? 1 : 0) + (onClose ? 1 : 0) + (extraActions ? 1 : 0)
  const actions = actionCount > 0 && (
    <Flex gap="xs" flexShrink={0} align="center">
      {extraActions}
      {copyable && (
        <IconButton
          aria-label={hasCopied ? 'Copied' : 'Copy code'}
          icon={hasCopied ? <Check size={14} /> : <Copy size={14} />}
          size="sm"
          variant="subtle"
          onClick={onCopy}
        />
      )}
      {onClose && (
        <IconButton aria-label="Close file" icon={<X size={14} />} size="sm" variant="subtle" onClick={onClose} />
      )}
    </Flex>
  )

  return (
    <Box
      position="relative"
      h="full"
      minH={0}
      display="flex"
      flexDirection="column"
      bg="surface.subtle"
      // So a caller's `borderRadius` actually clips the code inside
      // it. The scrolling happens on the inner box.
      overflow="hidden"
      {...boxProps}
    >
      {label ? (
        <CodeViewerHeader label={label}>{actions}</CodeViewerHeader>
      ) : (
        // Nothing to sit beside, so the controls float over the code.
        // That is the shape a fenced block in a document takes.
        actions && (
          <Flex position="absolute" top="sm" right="sm" zIndex={1}>
            {actions}
          </Flex>
        )
      )}

      <Box
        ref={scrollRef}
        onDoubleClick={onCodeDoubleClick ? (event) => onCodeDoubleClick(lineAt(event.target)) : undefined}
        flex={1}
        minH={0}
        overflow="auto"
        p="md"
        // Room for the controls where they float, so the first line
        // does not run underneath them. A one-line shell command is
        // exactly the case that breaks: it is short enough to have no
        // wrap and long enough to reach the corner.
        pr={label ? 'md' : gutterFor(actionCount)}
        // So the widget under picked lines can be as wide as the visible
        // code, not the longest line.
        sx={lineWidget ? { containerType: 'inline-size' } : undefined}
      >
        {emptyState ? (
          emptyState
        ) : isPreviewing ? (
          preview
        ) : (
          <CodeLines
            code={code}
            language={language}
            palette={palette}
            showLineNumbers={showLineNumbers}
            wrap={wrap}
            firstLineNumber={firstLineNumber}
            markedLines={markedLines}
            focusLine={focusLine}
            picking={picking}
            lineWidget={lineWidget}
          />
        )}
      </Box>

      {(footer || preview) && (
        <Flex
          align="center"
          px="md"
          py="xs"
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="surface.subtle"
          gap="md"
          flexShrink={0}
        >
          {preview && (
            <SegmentedControl
              size="xs"
              isFullWidth={false}
              ariaLabel="Show the file as"
              options={[
                { value: 'code', label: 'Code' },
                { value: 'preview', label: 'Preview' },
              ]}
              value={view}
              onChange={setView}
            />
          )}
          {footer && (
            <Flex flex={1} minW={0}>
              {footer}
            </Flex>
          )}
        </Flex>
      )}
    </Box>
  )
}

/**
 * Memoised: the highlighter memoises tokenising on `code`, but the
 * render callback still rebuilds every line and token element on any
 * re-render. That is a node per line and one per token — thousands for
 * a full canvas document — recreated when a parent re-renders for
 * reasons the code did not change.
 */
/** Right padding that clears `n` floating controls and the inset
 *  they sit at. A `sm` icon button is 32px and the gap between two is
 *  `xs`. */
function gutterFor(count: number): string {
  if (count === 0) return 'var(--chakra-space-md)'
  const buttons = count * 32 + (count - 1) * 4
  return `calc(var(--chakra-space-sm) * 2 + ${buttons}px)`
}

export const CodeViewer = memo(CodeViewerImpl)
