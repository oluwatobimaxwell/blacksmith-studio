import { Code2 } from 'lucide-react'
import { CodebaseTree } from '@blacksmith/common/codebase-explorer'
import { EmptyState, Flex } from '@blacksmith/ui-kit'
import type { StudioBranch } from '../../utils/studio-branch'
import { InnerPanelLayout } from '../../screen/components/layout/inner-panel-layout'
import { CodeFile } from '../../code/components/code-file'
import { useAppCodeView } from '../hooks/use-app-code-view'

interface Props {
  work: StudioBranch
  appId: string
  /** Where the tab's view is kept. */
  tab: { chatId: string; page: string }
}

/** An app's code in its own tab: its tree, and the file picked from it beside, read or edited as on the Code tab. */
export function AppCodeView({ work, appId, tab }: Props) {
  const code = useAppCodeView(work, appId, tab)
  return (
    <InnerPanelLayout
      persistWidthKey="app-tab:code-tree-width"
      list={<CodebaseTree source={code.source} activePath={code.file} onOpenFile={code.openFile} />}
    >
      <Flex direction="column" flex={1} minH={0}>
        {code.file ? (
          <CodeFile path={code.file} source={code.source} editing={code.editing} onClose={code.closeFile} />
        ) : (
          <EmptyState
            flex={1}
            justify="center"
            icon={<Code2 size={22} aria-hidden />}
            title="Pick a file"
            description="The app's files open here as its last save has them."
          />
        )}
      </Flex>
    </InnerPanelLayout>
  )
}
