import pluralize from 'pluralize'
import { Box, HStack } from '@chakra-ui/react'
import { ArrowDownRight, ArrowUpRight, FolderOpen } from 'lucide-react'
import { Button, Divider, Flex, Text } from '@blacksmith/ui-kit'
import type { CodebaseGraph } from '@/api/hooks/projects'
import type { TreeEntry, TreeLevel } from '../../hooks/use-codebase-tree'

interface Props {
  /** What the pointer is on, or what was clicked. Null when neither,
   *  which is when the level's own summary is the useful thing. */
  path: string | null
  level: TreeLevel
  graph: CodebaseGraph | undefined
  onEnter: (path: string) => void
  onOpenFile: (path: string) => void
}

/** Enough to see the shape of a file's dependencies without turning
 *  the panel into a second file tree. */
const MAX = 10

/**
 * What the thing you are pointing at actually is.
 *
 * The drawing says how things connect; this says what they are and
 * what it would cost to change them. For a file that is two lists —
 * what imports it, what it imports — and for a folder it is those same
 * two questions asked of everything inside it.
 *
 * With nothing in focus it describes the level instead, so the panel
 * is never blank and the first thing anybody reads is what this folder
 * is and how much of the project leans on it.
 */
export function MapDetail({ path, level, graph, onEnter, onOpenFile }: Props) {
  const entry = path ? level.entries.find((candidate) => candidate.path === path) : undefined

  if (!entry) return <LevelSummary level={level} />

  return entry.kind === 'folder' ? (
    <FolderDetail entry={entry} onEnter={onEnter} />
  ) : (
    <FileDetail entry={entry} graph={graph} onOpenFile={onOpenFile} />
  )
}

function LevelSummary({ level }: { level: TreeLevel }) {
  const folders = level.entries.filter((entry) => entry.kind === 'folder').length
  const files = level.entries.length - folders

  return (
    <Flex direction="column" gap="md" minW={0}>
      <Box>
        <Text fontSize="14px" fontWeight={600} color="ink">
          {level.path ? level.path.split('/').pop() : 'This repository'}
        </Text>
        <Text fontFamily="mono" fontSize="10.5px" color="ink.faint" noOfLines={1}>
          {level.path || '/'}
        </Text>
      </Box>

      <HStack spacing="lg">
        <Tally value={folders} label={pluralize('folder', folders)} />
        <Tally value={files} label={pluralize('file', files)} />
        <Tally value={level.fileCount} label="in total" />
      </HStack>

      {(level.incoming > 0 || level.outgoing > 0) && (
        <>
          <Divider />
          <Text fontSize="11.5px" color="ink.muted" lineHeight="relaxed">
            {`${level.incoming} imports reach into this folder from `}
            {`elsewhere, and it reaches out ${level.outgoing} times.`}
          </Text>
        </>
      )}

      <Divider />
      <Text fontSize="11.5px" color="ink.muted" lineHeight="relaxed">
        Click a folder to go inside it. Click a file to see what it connects to, and double-click to read it.
      </Text>
    </Flex>
  )
}

function FolderDetail({ entry, onEnter }: { entry: TreeEntry; onEnter: (path: string) => void }) {
  return (
    <Flex direction="column" gap="md" minW={0}>
      <Header entry={entry} />

      <HStack spacing="lg">
        <Tally value={entry.fileCount} label="files inside" />
        <Tally value={entry.importedBy} label="imports in" />
        <Tally value={entry.imports} label="imports out" />
      </HStack>

      <Text fontSize="11.5px" color="ink.muted" lineHeight="relaxed">
        {entry.importedBy === 0
          ? 'Nothing else in the project imports from this folder. It ' + 'stands on its own.'
          : `${entry.importedBy} imports elsewhere point at something in ` +
            'here, so changing what it exports reaches further than the ' +
            'folder itself.'}
      </Text>

      <Button
        variant="secondary"
        size="sm"
        leftIcon={<FolderOpen size={13} aria-hidden />}
        onClick={() => onEnter(entry.path)}
      >
        Open this folder
      </Button>
    </Flex>
  )
}

function FileDetail({
  entry,
  graph,
  onOpenFile,
}: {
  entry: TreeEntry
  graph: CodebaseGraph | undefined
  onOpenFile: (path: string) => void
}) {
  const edges = graph?.edges ?? []
  const importedBy = edges.filter((edge) => edge.target === entry.path).map((edge) => edge.source)
  const imports = edges.filter((edge) => edge.source === entry.path).map((edge) => edge.target)

  return (
    <Flex direction="column" gap="md" minW={0}>
      <Header entry={entry} />

      <HStack spacing="lg">
        <Tally value={importedBy.length} label="import this" />
        <Tally value={imports.length} label="imported here" />
      </HStack>

      <Divider />

      <Relations
        title="Imported by"
        icon={<ArrowUpRight size={11} aria-hidden />}
        paths={importedBy}
        empty="Nothing imports this. It is an entry point, or it is unused."
        onOpenFile={onOpenFile}
      />

      <Relations
        title="Imports"
        icon={<ArrowDownRight size={11} aria-hidden />}
        paths={imports}
        empty="This imports nothing from inside the repository."
        onOpenFile={onOpenFile}
      />

      <Button variant="secondary" size="sm" onClick={() => onOpenFile(entry.path)}>
        Read this file
      </Button>
    </Flex>
  )
}

function Header({ entry }: { entry: TreeEntry }) {
  return (
    <Box minW={0}>
      <Text fontSize="14px" fontWeight={600} color="ink" noOfLines={1}>
        {entry.name}
      </Text>
      <Text fontFamily="mono" fontSize="10.5px" color="ink.faint" noOfLines={1}>
        {entry.path}
      </Text>
    </Box>
  )
}

function Tally({ value, label }: { value: number; label: string }) {
  return (
    <Box>
      <Text fontFamily="mono" fontSize="19px" fontWeight={600} color="ink">
        {value}
      </Text>
      <Text fontSize="10.5px" color="ink.faint">
        {label}
      </Text>
    </Box>
  )
}

function Relations({
  title,
  icon,
  paths,
  empty,
  onOpenFile,
}: {
  title: string
  icon: React.ReactNode
  paths: string[]
  empty: string
  onOpenFile: (path: string) => void
}) {
  const shown = paths.slice(0, MAX)

  return (
    <Flex direction="column" gap="xs" minW={0}>
      <HStack spacing="xs" color="ink.faint">
        <Box aria-hidden>{icon}</Box>
        <Text variant="eyebrow" fontSize="10px">
          {title}
        </Text>
      </HStack>

      {shown.length === 0 && (
        <Text fontSize="11.5px" color="ink.muted" lineHeight="relaxed">
          {empty}
        </Text>
      )}

      {shown.map((path) => (
        <Box
          key={path}
          as="button"
          type="button"
          aria-label={`Read ${path}`}
          textAlign="left"
          w="100%"
          minW={0}
          py="3px"
          px="xs"
          mx="-4px"
          borderRadius="sm"
          _hover={{ bg: 'surface.subtle' }}
          onClick={() => onOpenFile(path)}
        >
          <Text fontSize="12px" color="ink" noOfLines={1}>
            {path.split('/').pop()}
          </Text>
          <Text fontSize="10px" color="ink.faint" noOfLines={1}>
            {path}
          </Text>
        </Box>
      ))}

      {paths.length > shown.length && (
        <Text fontSize="10.5px" color="ink.faint">
          {`and ${paths.length - shown.length} more`}
        </Text>
      )}
    </Flex>
  )
}
