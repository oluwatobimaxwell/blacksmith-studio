import { memo, type ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { CodeViewer, Link, Text, type CodeViewerProps } from '@blacksmith/ui-kit'
import { githubBlobUrl } from '../utils'
import { FileLabel } from './file-label'

interface FileShellProps extends Omit<CodeViewerProps, 'label' | 'footer' | 'onClose' | 'code'> {
  path: string
  repoFullName: string | null | undefined
  /** The branch the GitHub link opens at; the default branch when left out. */
  githubRef?: string
  onClose: () => void
  /** Footer text at the left — a line count and a size, where there
   *  is a file to count. */
  stats?: ReactNode
  /** Absent for a file that could not be read, which still gets the
   *  frame around whatever is shown instead. */
  code?: string
  /** Shown in place of the code for a file that is a picture, with the
   *  footer kept, unlike a refusal. */
  picture?: ReactNode
}

/**
 * The panel a file sits in, whichever way it turned out.
 *
 * One definition rather than two, because a file that will not open
 * needs the same chrome as one that does: the header saying which
 * file, the footer, and Close in the place Close always is. Building
 * that twice is how a refusal ends up as a sentence floating on an
 * empty canvas with no way to tell what it is about.
 */
/** Memoised: it builds the viewer's label and footer afresh, and the viewer redraws a node per line and token, so a
 *  redraw around it that leaves its props as they were stops here. */
export const FileShell = memo(function FileShell({
  path,
  repoFullName,
  githubRef,
  onClose,
  stats,
  code = '',
  picture,
  ...viewer
}: FileShellProps) {
  const githubUrl = githubBlobUrl(repoFullName, path, githubRef)

  return (
    // Edge to edge: the page around it already draws where it ends,
    // so a card of its own would only add a frame and a gutter.
    <Flex direction="column" h="full" minH={0}>
      <CodeViewer
        code={code}
        label={<FileLabel path={path} />}
        // No footer where there is no file to describe. Its two jobs
        // are counting lines and offering GitHub quietly, and a
        // refusal has no lines and makes that offer itself, as a
        // button. Left in, the same link appeared twice on one
        // screen.
        footer={
          viewer.emptyState ? undefined : (
            <Flex align="center" justify="space-between" gap="md" w="full">
              <Text fontSize="11px" color="ink.faint" fontFamily="mono">
                {stats}
              </Text>
              {githubUrl && (
                <Link
                  href={githubUrl}
                  isExternal
                  fontSize="11px"
                  color="ink.faint"
                  display="inline-flex"
                  alignItems="center"
                  gap="xs"
                >
                  Open on GitHub
                  <ExternalLink size={11} aria-hidden />
                </Link>
              )}
            </Flex>
          )
        }
        onClose={onClose}
        flex={1}
        minH={0}
        bg="surface.canvas"
        borderRadius="none"
        {...viewer}
        {...(picture ? { emptyState: picture, copyable: false } : {})}
      />
    </Flex>
  )
})
