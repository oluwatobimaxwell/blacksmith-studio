import { useMemo, useState } from 'react'
import { logLevel, type LogLevel } from '../../../../log-viewer/log-level'
import type { LogViewerLine } from '../../../../log-viewer/log-viewer'
import { numberedLines } from '../../../../log-viewer/numbered-lines'
import { downloadBlob } from '../../../../utils/download-blob'
import { matchCount } from '../../../../utils/match-count'

/** Which lines to show by how they read: every one, warnings and errors, or errors alone. */
export type LogLevelFilter = 'all' | 'warn' | 'error'

const SHOWN: Record<LogLevelFilter, readonly LogLevel[]> = {
  all: ['error', 'warn', 'info'],
  warn: ['error', 'warn'],
  error: ['error'],
}

/** A log to read: its lines as `toLines` lays them out, numbered unless it says otherwise, narrowed to warnings or
 *  errors and found by a search, and copied or downloaded whole as `fileName`. */
export function useLogSearch(
  all: string[],
  fileName: string,
  toLines: (all: string[]) => LogViewerLine[] = numberedLines,
) {
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState<LogLevelFilter>('all')
  const laid = useMemo(() => toLines(all), [all, toLines])
  const levels = useMemo(() => laid.map((line) => logLevel(line.text)), [laid])
  const wanted = search.trim().toLowerCase()
  const lines = useMemo(
    () =>
      laid.filter(
        (line, index) =>
          SHOWN[level].includes(levels[index] ?? 'info') && (!wanted || line.text.toLowerCase().includes(wanted)),
      ),
    [laid, levels, level, wanted],
  )
  const rawLog = useMemo(() => all.join('\n'), [all])

  return {
    lines,
    lineCount: all.length,
    rawLog,
    search,
    setSearch,
    level,
    setLevel,
    /** How many lines read as each, for the level filter. */
    levelCounts: useMemo(
      () => ({
        warn: levels.filter((each) => each === 'warn').length,
        error: levels.filter((each) => each === 'error').length,
      }),
      [levels],
    ),
    searchLine: wanted ? matchCount('line', lines.length) : '',
    emptyLabel: wanted ? 'No line matches.' : level !== 'all' ? 'No line reads that way.' : '',
    download: () => downloadBlob(new Blob([rawLog], { type: 'text/plain;charset=utf-8' }), fileName),
  }
}

export type LogSearchModel = ReturnType<typeof useLogSearch>
