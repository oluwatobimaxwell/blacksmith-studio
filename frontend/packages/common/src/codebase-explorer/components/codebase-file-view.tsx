import { useMemo, type ReactNode } from 'react'
import { Flex, Skeleton, type CodeViewerProps } from '@blacksmith/ui-kit'
import { useCodebaseFile, type CodebaseSource } from '../../queries/projects'
import { filePreviewProps, formatBytes, githubBlobUrl, imageDataUrl, languageForPath } from '../utils'
import { FileRefusal } from './file-refusal'
import { FileShell } from './file-shell'
import { ImagePreview } from './image-preview'

interface CodebaseFileViewProps {
  source: CodebaseSource
  path: string
  repoFullName: string | null | undefined
  /** The branch the GitHub link opens at; the default branch when left out. */
  githubRef?: string
  /** Lines to mark as changed, 1-based. */
  markedLines?: ReadonlySet<number>
  /** A line to bring into view and mark: where a search result points. */
  focusLine?: number
  /** Lets lines be picked from the gutter, with this under them: a comment on them, say. */
  lineWidget?: CodeViewerProps['lineWidget']
  /** More controls for a text file's header: an Edit button, say. */
  actions?: ReactNode
  /** A double-click on a text file's code, with the line it landed on. */
  onCodeDoubleClick?: CodeViewerProps['onCodeDoubleClick']
  onClose: () => void
}

/**
 * One file, or the reason it is not on screen.
 *
 * Everything that arrives here is whole: the server refuses a file
 * too big or too long rather than sending a prefix, so there is no
 * state where this shows part of something without saying so.
 */
export function CodebaseFileView({
  source,
  path,
  repoFullName,
  githubRef,
  markedLines,
  focusLine,
  lineWidget,
  actions,
  onCodeDoubleClick,
  onClose,
}: CodebaseFileViewProps) {
  const { data, isLoading, errorMessage, apiError } = useCodebaseFile(source, path)
  // Kept while the file reads the same, so the shell around the code, which is memoised, is not redrawn for it.
  const preview = useMemo(() => (data ? filePreviewProps(data.path, data.content) : {}), [data])

  if (isLoading) {
    return (
      <Flex direction="column" gap="sm" p="lg">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} h="13px" w={`${90 - (i % 4) * 15}%`} />
        ))}
      </Flex>
    )
  }

  if (errorMessage || !data) {
    // The frame stays. A refusal is still a file: the header says
    // which one, the footer stays put, and Close is where it always
    // is — rather than a sentence alone on an empty canvas with the
    // file's own name nowhere on screen.
    return (
      <FileShell
        path={path}
        repoFullName={repoFullName}
        githubRef={githubRef}
        onClose={onClose}
        copyable={false}
        emptyState={
          <FileRefusal
            code={apiError?.code}
            message={errorMessage}
            githubUrl={githubBlobUrl(repoFullName, path, githubRef)}
          />
        }
      />
    )
  }

  if (data.encoding === 'base64' && data.media_type) {
    return (
      <FileShell
        key={data.path}
        path={data.path}
        repoFullName={repoFullName}
        githubRef={githubRef}
        onClose={onClose}
        stats={formatBytes(data.size_bytes)}
        picture={<ImagePreview path={data.path} src={imageDataUrl(data.media_type, data.content)} />}
      />
    )
  }

  return (
    <FileShell
      // Keyed on the path so each file arrives fresh: scrolled to the
      // top, and showing the view its own kind of file opens in rather
      // than the one the last file was left on.
      key={data.path}
      path={data.path}
      repoFullName={repoFullName}
      githubRef={githubRef}
      onClose={onClose}
      code={data.content}
      markedLines={markedLines}
      lineWidget={lineWidget}
      focusLine={focusLine}
      actions={actions}
      onCodeDoubleClick={onCodeDoubleClick}
      language={languageForPath(data.path)}
      stats={`${data.lines} lines · ${formatBytes(data.size_bytes)}`}
      // The code is the whole screen here, not a block inside a
      // document, so it gets the palette that separates on hue.
      palette="vivid"
      {...preview}
    />
  )
}
