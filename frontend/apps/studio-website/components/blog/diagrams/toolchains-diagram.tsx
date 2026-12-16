'use client'

import { DiagramBox, DiagramCanvas, DiagramLine, DiagramPacket, useDiagramIds } from '@/components/shared'
import { TOOLCHAIN_BOXES, TOOLCHAIN_CACHE, TOOLCHAIN_LABELS, TOOLCHAIN_WRITER } from '@/data/diagrams/toolchains'
import { DIAGRAM_HUB_BOX, DIAGRAM_LABEL } from '@/lib/diagram-style'
import { TOOLCHAINS_LAYOUT as L } from '@/lib/toolchains-layout'

const TRAVEL = 1.2
const CYCLE = TRAVEL * 2 + 1

/** The launcher writes each tool into the server's one shared copy once; every box reads from it and none can write. */
export function ToolchainsDiagram() {
  const { path, arrow } = useDiagramIds()
  const cacheX = L.cache.x + L.cache.width / 2
  return (
    <DiagramCanvas
      label="Each server keeps one shared copy of the toolchains, such as Java 21, Gradle, Maven and Go. Only the launcher writes to it, installing what a project needs and is missing. Every box on the server reads its tools from that copy and cannot change it, so two Spring projects share one JDK and nothing is downloaded twice."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      <text x={L.writer.x} y={L.labelY} {...DIAGRAM_LABEL}>
        {TOOLCHAIN_LABELS.writer}
      </text>
      <text x={L.cache.x} y={L.labelY} {...DIAGRAM_LABEL}>
        {TOOLCHAIN_LABELS.cache}
      </text>
      <text x={L.box.x} y={L.labelY} {...DIAGRAM_LABEL}>
        {TOOLCHAIN_LABELS.boxes}
      </text>

      <DiagramLine id={path('write')} d={L.write} arrowId={arrow} />
      {L.reads.map((d, index) => (
        <DiagramLine key={d} id={path(`read-${index}`)} d={d} arrowId={arrow} />
      ))}

      <DiagramBox
        node={TOOLCHAIN_WRITER}
        x={L.writer.x}
        y={L.writer.y}
        width={L.writer.width}
        height={L.writer.height}
      />

      <rect {...L.cache} rx={16} {...DIAGRAM_HUB_BOX} />
      <text x={cacheX} y={L.cache.y + 34} textAnchor="middle" fill="white" fontSize={15} fontWeight={500}>
        {TOOLCHAIN_CACHE.title}
      </text>
      {TOOLCHAIN_CACHE.lines.map((line, index) => (
        <text
          key={line}
          x={cacheX}
          y={L.cache.y + 72 + index * 26}
          textAnchor="middle"
          fill="rgba(255,255,255,0.7)"
          fontSize={12.5}
        >
          {line}
        </text>
      ))}

      {TOOLCHAIN_BOXES.map((box, index) => (
        <DiagramBox
          key={box.title}
          node={box}
          x={L.box.x}
          y={L.rowTops[index]!}
          width={L.box.width}
          height={L.rowHeight}
        />
      ))}

      <DiagramPacket pathId={path('write')} seconds={TRAVEL} every={CYCLE} delay={0} />
      {L.reads.map((d, index) => (
        <DiagramPacket
          key={d}
          pathId={path(`read-${index}`)}
          seconds={TRAVEL}
          every={CYCLE}
          delay={TRAVEL + index * 0.25}
        />
      ))}
    </DiagramCanvas>
  )
}
