import { Code2 } from 'lucide-react'
import { CodebaseFileView, CodebaseTree } from '@blacksmith/common/codebase-explorer'
import { EmptyState, Flex } from '@blacksmith/ui-kit'
import { useCurrentProject } from '@/shared/hooks'
import { InnerPanelLayout } from '../../screen/components/layout/inner-panel-layout'
import { useOpenCodeFile } from '../hooks/use-open-code-file'

interface Props {
  projectId: string
  /** The chat whose view keeps the file open. */
  chatId: string
}

/** The project's code as it stands on its default branch, read-only, for a chat that changes none: the tree beside the
 *  file open. */
export function ProjectCodeView({ projectId, chatId }: Props) {
  const { project } = useCurrentProject()
  const { file, focusLine, openFile, closeFile } = useOpenCodeFile(chatId)
  const source = { projectId }
  return (
    <InnerPanelLayout
      persistWidthKey="task-studio:code-tree-width"
      list={<CodebaseTree source={source} activePath={file} onOpenFile={openFile} />}
    >
      <Flex direction="column" flex={1} minH={0}>
        {file ? (
          <CodebaseFileView
            source={source}
            path={file}
            repoFullName={project?.repo_full_name}
            focusLine={focusLine}
            onClose={closeFile}
          />
        ) : (
          <EmptyState
            flex={1}
            justify="center"
            icon={<Code2 size={22} aria-hidden />}
            title="Pick a file"
            description="Files open here as they stand on the project's default branch, to read and ask about."
          />
        )}
      </Flex>
    </InnerPanelLayout>
  )
}
