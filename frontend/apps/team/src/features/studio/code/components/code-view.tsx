import { Code2 } from 'lucide-react'
import { CodebaseFileView } from '@blacksmith/common/codebase-explorer'
import { Button, EmptyState, Flex } from '@blacksmith/ui-kit'
import { useCodeView } from '../hooks/use-code-view'
import { useFileEditing } from '../hooks/use-file-editing'
import type { StudioBranch } from '../../utils/studio-branch'
import { useCodeCommentsContext } from './code-comments/code-comments-context'
import { LineCommentCard } from './code-comments/line-comment-card'
import { useCodeReviewContext } from '../../review/components/code-review/code-review-context'
import { InnerPanelLayout } from '../../screen/components/layout/inner-panel-layout'
import { CodeExplorer } from './code-explorer'
import { EditFileButton } from './edit-file-button'
import { FileConflict } from './file-conflict'
import { FileEditor } from './file-editor'

/**
 * The code on a ticket's or a chat's branch, read from GitHub so it is there after
 * the sandbox that wrote it is gone: the whole tree, with what the change
 * did to each file and folder, beside the file open with its changed lines
 * marked. A search at the top of the tree finds text across the code, its
 * results in the tree's place. Lines are picked from the gutter to comment
 * on, and files and folders dragged from the tree onto the chat. While the
 * machine runs, a file can be edited and saved into it: Edit, or a
 * double-click on the code, which opens the editor at that line. The
 * Studio apps the chat works on are listed under the repository, each
 * read from its latest save and edited the same way.
 */
export function CodeView({ work }: { work: StudioBranch }) {
  const view = useCodeView(work)
  const comments = useCodeCommentsContext()
  const review = useCodeReviewContext()
  const editing = useFileEditing(work, view.source, view.file, view.fileApp)
  const file = view.file
  const isRepoFile = !view.fileApp
  return (
    <InnerPanelLayout
      persistWidthKey="task-studio:code-tree-width"
      list={
        <CodeExplorer
          work={work}
          activePath={view.file}
          activeApp={view.fileApp}
          onOpenFile={view.openFile}
          changes={view.changes}
          canDrag={comments !== null}
        />
      }
    >
      <Flex direction="column" flex={1} minH={0}>
        {file && editing.draft && editing.conflict ? (
          <FileConflict path={file} draft={editing.draft} theirs={editing.conflict.theirs} editing={editing} />
        ) : file && editing.draft ? (
          <FileEditor
            path={file}
            draft={editing.draft}
            editing={editing}
            markedLines={view.markedLines}
            focusLine={view.focusLine}
          />
        ) : file ? (
          <CodebaseFileView
            source={view.source}
            path={file}
            repoFullName={isRepoFile ? view.repoFullName : undefined}
            githubRef={isRepoFile ? view.ref : undefined}
            markedLines={view.markedLines}
            focusLine={view.focusLine}
            actions={editing.canEdit ? <EditFileButton editing={editing} /> : undefined}
            onCodeDoubleClick={editing.canEdit && !editing.needsMachine ? editing.start : undefined}
            lineWidget={
              review && isRepoFile
                ? (range, close) => (
                    <LineCommentCard
                      pick={{ path: file, side: 'new', ...range }}
                      review={review}
                      chat={comments}
                      onClose={close}
                    />
                  )
                : undefined
            }
            onClose={view.closeFile}
          />
        ) : (
          <EmptyState
            flex={1}
            justify="center"
            icon={<Code2 size={22} aria-hidden />}
            title="Pick a file"
            description="Files open here as they stand on this ticket's branch. The tree shows what this ticket changed, and the changed lines are marked in the file."
            action={
              view.openFirstChanged && (
                <Button variant="secondary" size="sm" onClick={view.openFirstChanged}>
                  Open the first changed file
                </Button>
              )
            }
          />
        )}
      </Flex>
    </InnerPanelLayout>
  )
}
