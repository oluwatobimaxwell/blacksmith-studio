import type { CodebaseProbeResult } from '@/api/hooks/projects'

/** How many of the entries are folders and how many files. */
export function countByType(entries: CodebaseProbeResult['entries']): { dirs: number; files: number } {
  const dirs = entries.filter((entry) => entry.type === 'dir').length
  return { dirs, files: entries.length - dirs }
}
