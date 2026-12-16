import { fileStatusMeta } from './file-status'
import { memo, useCallback, useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Box, Flex, useColorMode } from '@chakra-ui/react'
import { DiffModeEnum, DiffView, DiffViewWithMultiSelect, SplitSide } from '@git-diff-view/react'
import '@git-diff-view/react/styles/diff-view-pure.css'
import { Surface, Text, useLayerStyle } from '@blacksmith/ui-kit'
import type { ReviewFinding, TaskPrFile } from '@blacksmith/api'
import { asGitHunk } from './as-git-hunk'
import { diffLineSelection, type DiffLineSelection } from './diff-line-selection'
import { useCommentOnPick } from './use-comment-on-pick'
import { ViewedToggle } from './viewed-toggle'
import { usePickAcrossRows } from './use-pick-across-rows'
import { DiffNotes } from './diff-notes'
import { DIFF_THEME } from './diff-theme'
import type { DiffReviewer } from './diff-reviewer'
import { placeNotes } from './place-notes'
import { lineExtras, type LineExtras } from './line-extras'
import type { DiffThreads } from './diff-threads'

export type DiffMode = 'unified' | 'split'

interface DiffFileProps {
  file: TaskPrFile
  /** The reviewer's findings. Those on this file are drawn on their lines. */
  notes?: readonly ReviewFinding[]
  mode?: DiffMode
  /** Open to begin with. A large change opens its first files and leaves the
   *  rest shut, so its highlighting is paid for as they are opened. */
  defaultOpen?: boolean
  /** Who wrote the notes, drawn beside them when known. */
  reviewer?: DiffReviewer | null
  /** Lets lines be picked, as on GitHub: the plus beside a line, or a drag down the line numbers for a run. What
   *  this returns opens under the picked lines; `close` lets them go. */
  renderLineComment?: (selection: DiffLineSelection, close: () => void) => ReactNode
  /** Marks the file as read, as on GitHub's "Viewed": a viewed file starts folded, and ticking it folds it away. */
  viewed?: { isViewed: boolean; onToggle: () => void }
  /** Threads of the reader's own, under their lines on either side. */
  threads?: DiffThreads | null
}

const NO_NOTES: readonly ReviewFinding[] = []

/**
 * One changed file: a header you can collapse, and its hunks, with
 * whatever the reviewer said about its lines drawn under them.
 *
 * The header sticks while the body scrolls, because the question in
 * the other pane is usually about a specific file and losing its name
 * three hundred lines down means scrolling back to find out where you
 * are.
 *
 * A file with no patch is not a file with no changes — GitHub declines
 * to inline a diff for binaries and for anything very large — so it
 * says which it is rather than rendering an empty body that reads as
 * "nothing happened here".
 */
export const DiffFile = memo(function DiffFile({
  file,
  notes = NO_NOTES,
  mode = 'unified',
  defaultOpen = true,
  reviewer = null,
  renderLineComment,
  viewed,
  threads = null,
}: DiffFileProps) {
  const [isOpen, setOpen] = useState(defaultOpen && !viewed?.isViewed)
  const { colorMode } = useColorMode()
  const placed = useMemo(() => placeNotes(file, notes), [file, notes])
  const data = useMemo(
    () => ({
      oldFile: { fileName: file.path },
      newFile: { fileName: file.path },
      hunks: [asGitHunk(file)],
    }),
    [file],
  )

  const extendData = useMemo(() => lineExtras(placed.byLine, threads), [placed, threads])
  const noteCount = useMemo(
    () => placed.loose.length + Object.values(placed.byLine).reduce((sum, line) => sum + line.data.length, 0),
    [placed],
  )
  const status = fileStatusMeta(file.status).label
  const frameStyle = useLayerStyle('diffFile')
  const headerStyle = useLayerStyle('diffFileHeader')
  const viewStyle = useLayerStyle('diffView')
  const renderLineNotes = useCallback(
    ({ data, side, lineNumber }: { data: LineExtras; side: SplitSide; lineNumber: number }) => (
      <>
        {data.findings.length > 0 && <DiffNotes notes={data.findings} reviewer={reviewer} />}
        {data.thread && threads?.render(side === SplitSide.old ? 'old' : 'new', lineNumber)}
      </>
    ),
    [reviewer, threads],
  )
  const renderWidget = useCallback(
    ({
      side,
      lineNumber,
      fromLineNumber,
      onClose,
    }: {
      side: SplitSide
      lineNumber: number
      fromLineNumber: number
      onClose: () => void
    }) =>
      renderLineComment?.(
        diffLineSelection(
          file.path,
          file.patch ?? '',
          side === SplitSide.old ? 'old' : 'new',
          fromLineNumber,
          lineNumber,
        ),
        onClose,
      ),
    [renderLineComment, file],
  )
  const commentOnPick = useCommentOnPick()
  const pickArea = usePickAcrossRows(isOpen && !!renderLineComment && !!file.patch)
  const viewMode = mode === 'split' ? DiffModeEnum.Split : DiffModeEnum.Unified

  return (
    <Surface borderRadius="md" p={0} flexShrink={0} sx={frameStyle}>
      <Flex
        align="center"
        position="sticky"
        top={0}
        zIndex={1}
        bg="surface.subtle"
        borderBottomWidth={isOpen ? '1px' : 0}
        borderColor="border.subtle"
        _hover={{ bg: 'surface.paper' }}
        pr={viewed ? 'md' : 0}
        sx={headerStyle}
      >
        <Flex
          as="button"
          type="button"
          onClick={() => setOpen((open) => !open)}
          align="center"
          gap="sm"
          flex={1}
          minW={0}
          textAlign="left"
          px="md"
          py="sm"
          aria-expanded={isOpen}
        >
          <Box color="ink.faint" flexShrink={0} display="flex">
            {isOpen ? <ChevronDown size={13} aria-hidden /> : <ChevronRight size={13} aria-hidden />}
          </Box>

          {/* The tail of the path is what identifies a file; the
           * directories in front of it are the part you already know.
           * Both are here, with the weight on the half that answers
           * "which file am I looking at". */}
          <Text
            as="span"
            fontSize="12.5px"
            fontFamily="mono"
            color="ink.faint"
            flexShrink={1}
            minW={0}
            noOfLines={1}
            dir="rtl"
          >
            {/* Marked left-to-right inside the right-to-left box, so the
                box still cuts from the left but the slashes and
                underscores stay where they are written. */}
            {`‎${_dirname(file.path)}‎`}
          </Text>
          <Text as="span" fontSize="12.5px" fontFamily="mono" color="ink" fontWeight={500} flexShrink={0}>
            {_basename(file.path)}
          </Text>

          {status && (
            <Text
              as="span"
              fontSize="10.5px"
              color="ink.muted"
              textTransform="uppercase"
              letterSpacing="0.06em"
              flexShrink={0}
            >
              {status}
            </Text>
          )}

          <Flex align="baseline" gap="sm" ml="auto" flexShrink={0} fontSize="11.5px">
            {noteCount > 0 && (
              <Text as="span" color="warning">
                {noteCount === 1 ? '1 note' : `${noteCount} notes`}
              </Text>
            )}
            {file.additions > 0 && (
              <Text as="span" color="success" fontFamily="mono">
                +{file.additions}
              </Text>
            )}
            {file.deletions > 0 && (
              <Text as="span" color="danger" fontFamily="mono">
                −{file.deletions}
              </Text>
            )}
          </Flex>
        </Flex>
        {viewed && (
          <ViewedToggle
            isViewed={viewed.isViewed}
            onToggle={() => {
              setOpen(viewed.isViewed)
              viewed.onToggle()
            }}
          />
        )}
      </Flex>

      {isOpen && placed.loose.length > 0 && <DiffNotes notes={placed.loose} reviewer={reviewer} />}

      {isOpen &&
        (file.patch ? (
          <Box ref={pickArea} sx={{ ...DIFF_THEME, ...viewStyle }}>
            {renderLineComment ? (
              <DiffViewWithMultiSelect<LineExtras>
                data={data}
                extendData={extendData}
                renderExtendLine={renderLineNotes}
                diffViewMode={viewMode}
                diffViewTheme={colorMode === 'dark' ? 'dark' : 'light'}
                diffViewHighlight
                diffViewFontSize={12}
                diffViewAddWidget
                renderWidgetLine={renderWidget}
                onCreateUseWidgetHook={commentOnPick.onCreateUseWidgetHook as never}
                onMultiSelectComplete={commentOnPick.onMultiSelectComplete}
              />
            ) : (
              <DiffView<LineExtras>
                data={data}
                extendData={extendData}
                renderExtendLine={renderLineNotes}
                diffViewMode={viewMode}
                diffViewTheme={colorMode === 'dark' ? 'dark' : 'light'}
                diffViewHighlight
                diffViewFontSize={12}
              />
            )}
          </Box>
        ) : (
          <Box px="md" py="md">
            <Text fontSize="12.5px" color="ink.muted">
              No diff available for this file — it is binary, or too large for GitHub to show inline.
            </Text>
          </Box>
        ))}
    </Surface>
  )
})

function _basename(path: string): string {
  const cut = path.lastIndexOf('/')
  return cut === -1 ? path : path.slice(cut + 1)
}

function _dirname(path: string): string {
  const cut = path.lastIndexOf('/')
  return cut === -1 ? '' : `${path.slice(0, cut)}/`
}
