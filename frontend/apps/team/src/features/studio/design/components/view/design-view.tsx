import { Flex, Skeleton } from '@blacksmith/ui-kit'
import { useDesignNoteComposer } from '../../hooks/use-design-note-composer'
import { useFrameAgent } from '../../hooks/use-frame-agent'
import { useDesignModes } from '../../hooks/use-design-modes'
import { useDesignShortcuts } from '../../hooks/use-design-shortcuts'
import { useDesignView } from '../../hooks/use-design-view'
import { useSnipSetup } from '../../hooks/use-snip-setup'
import type { StudioBranch } from '../../../utils/studio-branch'
import { DesignFrame } from './design-frame'
import { DesignFrameRefused } from './design-frame-refused'
import { DesignNoEnvironment } from './design-no-environment'
import { DesignNoteOverlay } from './design-note-overlay'
import { DesignToolbar } from './design-toolbar'
import { SnipSetupDrawer } from './snip-setup-drawer'

/** The Previews page: the work's site in a frame, a ticket's own feature environment or else the project's test
 *  environment, or why it can't be shown here, with a bar floating over it to use the page, snip it, write a note, or
 *  give the verdict, and, while the site lacks the snip script, a way to learn how to add it. The notes are read in the
 *  Reviews tab. */
export function DesignView({ work }: { work: StudioBranch }) {
  const { target } = work
  const view = useDesignView(work)
  const agent = useFrameAgent(view.address, view.follow)
  const composer = useDesignNoteComposer(target, view, agent)
  const modes = useDesignModes(composer, view.hasEnvironment && !view.isRefused)
  useDesignShortcuts(composer, modes)
  const setup = useSnipSetup(target, view.address)
  if (view.isLoading) return <Skeleton flex={1} m="md" borderRadius="md" />
  if (!view.hasEnvironment) return <DesignNoEnvironment view={view} />
  return (
    <Flex direction="column" flex={1} minH={0}>
      <DesignToolbar view={view} canFrame={!view.isRefused} />
      <Flex position="relative" direction="column" flex={1} minW={0} minH={0}>
        {view.isRefused ? (
          <DesignFrameRefused address={view.address} />
        ) : (
          <DesignFrame key={view.frameKey} view={view} agent={agent} />
        )}
        <DesignNoteOverlay
          target={target}
          composer={composer}
          modes={modes}
          onSetup={!view.isRefused && agent.isMissing ? setup.open : undefined}
        />
      </Flex>
      <SnipSetupDrawer setup={setup} />
    </Flex>
  )
}
