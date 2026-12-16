import pluralize from 'pluralize'
import { useState } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { Box, HStack } from '@chakra-ui/react'
import { Alert, EmptyState, Flex, SplitScreen, Spinner, Text } from '@blacksmith/ui-kit'
import { useCodebaseGraph } from '@/api/hooks/projects'
import { useCodebaseTree } from '../../hooks/use-codebase-tree'
import { useMapState } from '../../hooks/use-map-state'
import { CodebaseFile } from '../codebase-file'
import { MapCrumbs } from './map-crumbs'
import { MapDetail } from './map-detail'
import { MapExplorer } from './map-explorer'
import '@xyflow/react/dist/style.css'

interface Props {
  projectId: string
  repoFullName: string | null | undefined
  activePath: string | null
  /** Hand the file to the full-width reader and leave the map. For
   *  when the panel is not enough room. */
  onOpenFile: (path: string) => void
  onOpenSetup: () => void
}

/**
 * The repository, walked into rather than looked at.
 *
 * One folder fills the view: itself in the middle, what it contains
 * around it, and the imports between those things drawn across the
 * gap. A folder is a door — click it and it becomes the middle, and
 * the ring becomes its contents. The trail along the top is the way
 * back out, from any depth, in one press.
 *
 * Which means nothing on screen is ever more than a person can hold.
 * The alternative, every file at once, answers "is this complicated"
 * and nothing else.
 */
export function CodebaseMap({ projectId, repoFullName, activePath, onOpenFile, onOpenSetup }: Props) {
  const graph = useCodebaseGraph(projectId)
  // Where you are and what you have picked both live in the URL, so
  // the view can be sent to somebody or come back tomorrow. Hover does
  // not: it changes on every pointer move and means nothing once the
  // pointer has gone.
  const nav = useMapState()
  const level = useCodebaseTree(graph.data, nav.path)

  const [hovered, setHovered] = useState<string | null>(null)
  const { selected, select: setSelected } = nav

  const selectedEntry = selected ? level.entries.find((entry) => entry.path === selected) : undefined
  // A selected file is being read, and reading must not be interrupted
  // by the pointer wandering across the map on its way somewhere. So
  // hover previews only while nothing is open: once a file is up,
  // selection holds the panel until something else is chosen.
  const isReading = selectedEntry?.kind === 'file'
  const inFocus = isReading ? selected : (hovered ?? selected)

  if (graph.isPending) {
    return <MapMessage>Reading the repository…</MapMessage>
  }

  if (graph.isError) {
    return <MapMessage spinner={false}>{graph.error.message || 'The map could not be built.'}</MapMessage>
  }

  if (graph.data?.status === 'building') {
    return <MapMessage>Working out what imports what. This takes a few seconds the first time.</MapMessage>
  }

  if (level.entries.length === 0) {
    return (
      <Flex align="center" justify="center" h="100%" p="xl">
        <EmptyState
          title="Nothing to map yet"
          description="No Python or TypeScript files were found in this repository."
        />
      </Flex>
    )
  }

  return (
    <Flex direction="column" h="100%" minH={0}>
      {graph.data?.status === 'stale' && (
        <Box px="lg" pt="md">
          <Alert intent="info" title="The repository has moved on">
            This map is of an earlier commit. A new one is being built and will appear on its own.
          </Alert>
        </Box>
      )}

      <Box px="lg" pt="md" pb="sm" borderBottomWidth="1px" borderColor="border.subtle">
        <MapCrumbs path={nav.path} onGoTo={nav.goTo} />
      </Box>

      {/* Resizable, and it has to be: the panel holds a paragraph of
          summary one moment and a file of source the next, and those
          two want very different widths. No `onClose` — the panel is
          part of the view rather than something opened over it, so
          there is nothing to shut. */}
      <SplitScreen
        flex="1"
        minH={0}
        isOpen
        resizable
        right={
          isReading && selected ? (
            <CodebaseFile
              projectId={projectId}
              path={selected}
              repoFullName={repoFullName}
              onOpenFile={setSelected}
              // Closing the file returns to what it connects to,
              // rather than emptying the panel.
              onClose={() => setSelected(null)}
              onOpenSetup={onOpenSetup}
            />
          ) : (
            <Box p="lg" minW={0}>
              <MapDetail
                path={inFocus}
                level={level}
                graph={graph.data}
                // `enter` drops the selection itself, in the same
                // URL write.
                onEnter={nav.enter}
                onOpenFile={onOpenFile}
              />
            </Box>
          )
        }
        rightWidth={{ base: '100%', md: '360px' }}
        minRightWidth={260}
        maxRightWidth="65%"
        rightBg="surface.paper"
        persistWidthKey="codebase:map-panel-width"
      >
        <Box h="100%" minW={0} minH="360px">
          {/* The provider has to sit outside whatever calls
              `useReactFlow`, which is how the explorer animates the
              viewport when you change level. */}
          <ReactFlowProvider>
            <MapExplorer
              graph={graph.data}
              nav={nav}
              selected={selected}
              activePath={activePath}
              onSelect={setSelected}
              onHover={setHovered}
              onOpenFile={onOpenFile}
            />
          </ReactFlowProvider>
        </Box>
      </SplitScreen>

      <MapFooting
        scanned={graph.data?.files_scanned ?? 0}
        truncated={graph.data?.truncated ?? false}
        unresolved={graph.data?.unresolved ?? 0}
      />
    </Flex>
  )
}

function MapMessage({ children, spinner = true }: { children: React.ReactNode; spinner?: boolean }) {
  return (
    <Flex align="center" justify="center" h="100%" p="xl">
      <HStack spacing="sm">
        {spinner && <Spinner size="sm" />}
        <Text fontSize="13px" color="ink.muted">
          {children}
        </Text>
      </HStack>
    </Flex>
  )
}

/** What the picture is and is not, said out loud. A map that implied
 *  it held the whole repository would be the one thing a map of a
 *  repository must not do. */
function MapFooting({ scanned, truncated, unresolved }: { scanned: number; truncated: boolean; unresolved: number }) {
  return (
    <Box px="lg" py="sm" borderTopWidth="1px" borderColor="border.subtle">
      <Text fontSize="10.5px" color="ink.faint">
        {`${pluralize('file', scanned, true)} read`}
        {truncated && ', and the repository is larger than this map goes'}
        {unresolved > 0 && `. ${unresolved} imports point outside the repository and are not drawn`}.
      </Text>
    </Box>
  )
}
