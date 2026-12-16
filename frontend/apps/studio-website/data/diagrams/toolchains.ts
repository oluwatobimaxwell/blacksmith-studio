import type { DiagramNode } from '@/data/diagrams/diagram-node'

/** The one program that may write to the server's shared toolchains. */
export const TOOLCHAIN_WRITER: DiagramNode = { title: 'Launcher', detail: 'Installs what is missing' }

/** The server's one copy of each tool. */
export const TOOLCHAIN_CACHE = { title: 'Shared toolchains', lines: ['Java 21', 'Gradle', 'Maven', 'Go'] }

/** Boxes on the same server, each reading the tools it needs from the one copy. */
export const TOOLCHAIN_BOXES: DiagramNode[] = [
  { title: 'A Spring project', detail: 'Reads Java 21 and Gradle' },
  { title: 'Another Spring project', detail: 'Same JDK, nothing downloaded' },
  { title: 'A Go service', detail: 'Reads Go' },
]

export const TOOLCHAIN_LABELS = { writer: 'ONLY IT WRITES', cache: 'ONE COPY PER SERVER', boxes: 'BOXES ONLY READ' }
