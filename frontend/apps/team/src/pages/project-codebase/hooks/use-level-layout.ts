import { useMemo } from 'react'
import type { LevelLink, TreeEntry, TreeLevel } from './use-codebase-tree'

const WIDTH = 1080
const HEIGHT = 640
const CENTRE_Y = HEIGHT / 2

/** Where the folder you are in sits: at the left edge, on the centre
 *  line. It is the way into this region, and a way in belongs at the
 *  start of the reading order rather than in the middle of the thing
 *  it leads to — where it is also the one obstacle every line between
 *  two children has to get around. */
const HUB_X = 120

/** The hub is a destination, not a mark in the data, so it is sized to
 *  hold a word rather than scaled against anything. */
const HUB_RADIUS = 46

const MIN_RADIUS = 13
const MAX_RADIUS = 34

/** How wide the fan opens, in radians. Well short of a half circle:
 *  near 180° the children at the ends curl back around until they sit
 *  level with the hub, and what should read as a fan opening to the
 *  right reads as a C with the way in stuck in its hollow. At this
 *  angle every child is plainly to the right of where you came in. */
const FAN = Math.PI * 0.62

/** Past this many children a fan stops being readable and the view
 *  says so rather than drawing something nobody can point at. */
export const MAX_ON_RING = 34

export interface PlacedEntry extends TreeEntry {
  x: number
  y: number
  radius: number
  /** Where the label goes relative to the mark, so text on the left of
   *  the ring reads outwards to the left. */
  anchor: 'start' | 'middle' | 'end'
  labelX: number
  labelY: number
  index: number
}

export interface PlacedLink extends LevelLink {
  d: string
  width: number
}

export interface LevelLayout {
  entries: PlacedEntry[]
  links: PlacedLink[]
  byPath: Map<string, PlacedEntry>
  hidden: number
  hub: { x: number; y: number; radius: number }
  width: number
  height: number
}

/**
 * One folder's contents, fanned out to the right of the way in.
 *
 * Placed rather than simulated, because at a single level there is
 * nothing to solve: the parent is the entry point, its children are
 * what it holds, and where a child sits carries no meaning a force
 * would discover. Placing them buys a picture that is the same shape
 * every time, so moving between folders reads as turning pages rather
 * than watching a new diagram assemble itself.
 *
 * The fan opens rightwards from the hub. Left to right is how the
 * page is read anyway, and it leaves the middle of the view free for
 * the lines between siblings, which is where the architecture of the
 * folder actually shows: which of these things lean on each other,
 * and how hard.
 */
export function useLevelLayout(level: TreeLevel): LevelLayout {
  return useMemo(() => {
    const shown = level.entries.slice(0, MAX_ON_RING)
    const weights = shown.map((entry) => weightOf(entry))
    const busiest = Math.max(1, ...weights)

    // The fan grows with what is on it, so twenty children are not
    // shoulder to shoulder. Not capped to the pane: the viewport is
    // fitted to whatever this produces, so a taller fan costs nothing
    // but zoom level, whereas a capped one costs legibility.
    const ry = 100 + shown.length * 21
    // Only slightly wider than tall. Stretched much further, the
    // children at the ends of the fan come back towards the hub while
    // the middle one flies off, the arc reads as a C, and the hub
    // sits in its hollow rather than at the mouth of it.
    const rx = ry * 1.25

    const entries: PlacedEntry[] = shown.map((entry, index) => {
      // Top to bottom down the fan, which is the order the panel
      // beside it lists them in. A single child sits straight ahead
      // rather than at the top of a fan of one.
      const step = shown.length === 1 ? 0.5 : index / (shown.length - 1)
      const angle = -FAN / 2 + step * FAN
      const x = HUB_X + Math.cos(angle) * rx
      const y = CENTRE_Y + Math.sin(angle) * ry
      const radius = radiusFor(weightOf(entry), busiest)
      const outward = 10

      // Everything is to the right of the hub, so every label reads
      // outwards the same way.
      const anchor = 'start' as const

      return {
        ...entry,
        x,
        y,
        radius,
        anchor,
        labelX: x + radius + outward,
        labelY: y + 4,
        index,
      }
    })

    const byPath = new Map(entries.map((entry) => [entry.path, entry]))
    const heaviest = Math.max(1, ...level.links.map((link) => link.weight))

    const links: PlacedLink[] = level.links.flatMap((link) => {
      const from = byPath.get(link.source)
      const to = byPath.get(link.target)
      if (!from || !to) return []
      return [
        {
          ...link,
          d: chord(from, to),
          // Thickness is the count. A hairline and a heavy arc between
          // the same two folders mean very different things about how
          // entangled they are.
          width: 0.8 + (link.weight / heaviest) * 4.2,
        },
      ]
    })

    return {
      entries,
      links,
      byPath,
      hidden: Math.max(0, level.entries.length - shown.length),
      hub: { x: HUB_X, y: CENTRE_Y, radius: HUB_RADIUS },
      width: WIDTH,
      height: HEIGHT,
    }
  }, [level])
}

/** What a mark's size stands for: for a file, how many files import
 *  it; for a folder, how many imports reach into it. */
function weightOf(entry: TreeEntry): number {
  return entry.kind === 'folder' ? Math.max(entry.importedBy, entry.fileCount) : entry.importedBy
}

function radiusFor(weight: number, busiest: number): number {
  return MIN_RADIUS + Math.sqrt(Math.max(0, weight) / busiest) * (MAX_RADIUS - MIN_RADIUS)
}

/** A shallow arc bowed away from the hub, so a line between two
 *  children curves into the open space on the right rather than back
 *  across the way in. */
function chord(from: PlacedEntry, to: PlacedEntry): string {
  const midX = (from.x + to.x) / 2 + Math.abs(from.y - to.y) * 0.12
  const midY = (from.y + to.y) / 2
  return `M${from.x},${from.y} Q${midX},${midY} ${to.x},${to.y}`
}
