import { useCodebaseFile } from '@/api/hooks/projects'
import {
  projectStack,
  readShape,
  runtimeRequirements,
  setupRoutes,
  type Requirement,
  type SetupRoute,
  type StackHalf,
} from '../utils'

/** The file the CLI leaves at the root of everything it writes. */
const CONFIG_PATH = 'blacksmith.config.json'

interface Options {
  projectId: string
  repoFullName?: string | null
  /** Left false where the answer is not on screen yet, so nobody
   *  pays a request for a panel they never opened. */
  isEnabled?: boolean
}

export interface ProjectShapeResult {
  isLoading: boolean
  /** False for a repository somebody brought themselves. There is no
   *  config to read, so there is nothing true to say about what it is
   *  written in or how it runs. */
  isScaffold: boolean
  stack: StackHalf[]
  requirements: Requirement[]
  routes: SetupRoute[]
}

/**
 * What this repository is, answered once from its own config.
 *
 * Read through the same endpoint the file viewer uses — the explorer
 * can already read a file, and this is a file — and under the same
 * query key wherever it is asked, so the welcome screen naming the
 * frameworks and the panel listing the steps share one request.
 */
export function useProjectShape({ projectId, repoFullName, isEnabled = true }: Options): ProjectShapeResult {
  const { data, isLoading } = useCodebaseFile({ projectId }, isEnabled ? CONFIG_PATH : null)
  const config = data?.content ?? null
  const shape = readShape(config)

  return {
    isLoading,
    isScaffold: shape !== null,
    stack: shape ? projectStack(shape) : [],
    requirements: shape ? runtimeRequirements(shape) : [],
    routes: setupRoutes(repoFullName, config),
  }
}
