import { CodebaseTree } from '@blacksmith/common/codebase-explorer'
import { Navigate } from 'react-router-dom'
import { Flex } from '@chakra-ui/react'
import { SplitScreen, Text, useDisclosure } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCloseOverlayRoute, useCodebaseSummary, useCurrentProject } from '@/shared/hooks'
import { CodebaseDock, CodebaseFile, CodebaseHeader, CodebaseMap, LocalSetupPanel } from './components'
import { useCodebasePage, useCodebaseView } from './hooks'

/**
 * The repository, readable, with the whole screen.
 *
 * Full bleed rather than a page in the workspace shell: reading code
 * is the one thing here that a rail and a breadcrumb take room from
 * without giving anything back, and the route drops the shell with
 * `hideRail`. That makes the toolbar the only way out, which is why
 * it carries one.
 *
 * Two panes side by side rather than `Page`'s detail slot — that slot
 * is a right-hand aside and caps at 60%, which would leave the code
 * with less room than the folder names beside it.
 *
 * Read-only, and not as a matter of policy: the web container mounts
 * the workspace read-only, so there is no write path to leave out.
 */
export default function ProjectCodebasePage() {
  const { workspaceId, projectId, project } = useCurrentProject()
  const p = useBuildPath()
  const leave = useCloseOverlayRoute(p.build(Path.Project))
  const summary = useCodebaseSummary(projectId)
  const { path, open, close } = useCodebasePage()
  const setup = useDisclosure()
  // Open by default: the tree is how somebody gets anywhere. Closing
  // it is for reading one long file without it in the way.
  const files = useDisclosure({ defaultIsOpen: true })
  // Closed by default: somebody who clicked into the codebase most
  // often means a file, and the map is the answer to a different
  // question they have to ask for. In the URL rather than in state,
  // so a link to a folder on the map arrives showing the map.
  const map = useCodebaseView()

  if (!projectId || !workspaceId) {
    return <Navigate to={p.build(Path.Projects)} replace />
  }

  return (
    // `relative`, because the dock is positioned against the page
    // rather than against whichever panel happens to be open.
    <Flex direction="column" h="100dvh" minH={0} bg="surface.canvas" position="relative">
      <CodebaseHeader
        summary={summary}
        projectName={project?.name || 'Project'}
        repoFullName={project?.repo_full_name}
        onLeave={leave}
        areFilesOpen={files.isOpen}
        onToggleFiles={files.onToggle}
      />

      {/* Two splitters, nested, because each one owns a single panel
          and this page wants one either side: the tree is navigation
          and the instructions are reference, with the file between
          them. Both are resizable and both remember their width —
          how much room a path or a command needs is a property of
          the project, not something a constant can know. */}
      <SplitScreen
        isOpen={files.isOpen}
        placement="left"
        right={<CodebaseTree source={{ projectId }} activePath={path} onOpenFile={open} />}
        // The page's own ground rather than paper, so the rail
        // recedes and the code beside it comes forward.
        rightBg="surface.canvas"
        rightWidth={{ base: '100%', md: '300px' }}
        minRightWidth={200}
        maxRightWidth="40%"
        persistWidthKey="codebase:tree-width"
      >
        <SplitScreen
          isOpen={setup.isOpen}
          onClose={setup.onClose}
          rightHeader={
            <Flex direction="column" gap="2px" minW={0}>
              <Text variant="eyebrow" fontSize="10px" color="ink.faint">
                On your machine
              </Text>
              <Text fontSize="13.5px" fontWeight={600} color="ink">
                Run it locally
              </Text>
            </Flex>
          }
          right={<LocalSetupPanel isOpen={setup.isOpen} projectId={projectId} repoFullName={project?.repo_full_name} />}
          // Same ground as the tree. Both rails sit on the page's own
          // background and the code comes forward on its own — the
          // viewer paints `surface.subtle`, a step above this.
          rightBg="surface.canvas"
          rightWidth={{ base: '100%', md: '400px' }}
          minRightWidth={320}
          maxRightWidth="50%"
          persistWidthKey="codebase:setup-width"
        >
          {map.isMapOpen ? (
            <CodebaseMap
              projectId={projectId}
              repoFullName={project?.repo_full_name}
              activePath={path}
              onOpenSetup={setup.onOpen}
              // Opening a file from the map closes it. The map is how
              // you choose what to read, and leaving it up would mean
              // answering the question and then hiding the answer.
              onOpenFile={(next) => {
                open(next)
                map.closeMap()
              }}
            />
          ) : (
            <CodebaseFile
              projectId={projectId}
              path={path}
              repoFullName={project?.repo_full_name}
              onOpenFile={open}
              onClose={close}
              onOpenSetup={setup.onOpen}
            />
          )}
        </SplitScreen>
      </SplitScreen>

      <CodebaseDock
        summary={summary}
        isMapOpen={map.isMapOpen}
        onToggleMap={map.toggleMap}
        isSetupOpen={setup.isOpen}
        onOpenSetup={setup.onToggle}
      />
    </Flex>
  )
}
