'use client'

import { DiagramBox, DiagramCanvas, DiagramLine, DiagramPacket, useDiagramIds } from '@/components/shared'
import { ARCHIVE_BACKEND, ARCHIVE_LABELS, ARCHIVE_STEPS } from '@/data/diagrams/archive-stream'
import { DIAGRAM_GROUP, DIAGRAM_HUB_BOX, DIAGRAM_KEY, DIAGRAM_LABEL } from '@/lib/diagram-style'
import { ARCHIVE_STREAM_LAYOUT as L } from '@/lib/archive-stream-layout'

const HOP = 0.7
const CYCLE = HOP * L.flow.length + 1.4

/** A suspended box's disk on its way to the bucket: packed, compressed and sealed as one stream, so no archive file
 *  is ever written on the server. The backend hands over the box's key and a one-file upload link, in gold. */
export function ArchiveStreamDiagram() {
  const { path, arrow } = useDiagramIds()
  return (
    <DiagramCanvas
      label="Archiving a box: its volume is read as a stream, packed with tar, compressed with zstd, sealed with AES-256-GCM and uploaded to the bucket in parts, without an archive file ever being written on the server. The studio backend gives the seal the box's own key, and the upload a link for one file that lasts ten minutes."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      <rect {...L.serverBand} rx={16} {...DIAGRAM_GROUP} />
      <text x={L.serverBand.x + 14} y={L.serverLabelY} {...DIAGRAM_LABEL}>
        {ARCHIVE_LABELS.server}
      </text>

      {L.flow.map((d, index) => (
        <DiagramLine key={d} id={path(`flow-${index}`)} d={d} arrowId={arrow} />
      ))}
      <DiagramLine id={path('seal')} d={L.toSeal} arrowId={arrow} />
      <DiagramLine id={path('bucket')} d={L.toBucket} arrowId={arrow} />

      <rect {...L.backend} rx={12} {...DIAGRAM_HUB_BOX} />
      <text
        x={L.backend.x + L.backend.width / 2}
        y={L.backend.y + 25}
        textAnchor="middle"
        fill="white"
        fontSize={14}
        fontWeight={500}
      >
        {ARCHIVE_BACKEND.title}
      </text>
      <text
        x={L.backend.x + L.backend.width / 2}
        y={L.backend.y + 42}
        textAnchor="middle"
        fill="rgba(255,255,255,0.62)"
        fontSize={11.5}
      >
        {ARCHIVE_BACKEND.detail}
      </text>
      <text x={L.keyLabel.x} y={L.keyLabel.y} fill="rgba(255,255,255,0.7)" fontSize={11.5}>
        {ARCHIVE_LABELS.key}
      </text>
      <text x={L.linkLabel.x} y={L.linkLabel.y} textAnchor="end" fill="rgba(255,255,255,0.7)" fontSize={11.5}>
        {ARCHIVE_LABELS.link}
      </text>

      {ARCHIVE_STEPS.map((step, index) => (
        <DiagramBox key={step.title} node={step} x={L.xs[index]!} y={L.top} width={L.stepWidth} height={L.stepHeight} />
      ))}

      <DiagramPacket pathId={path('seal')} seconds={HOP} every={CYCLE} delay={0} color={DIAGRAM_KEY} />
      <DiagramPacket pathId={path('bucket')} seconds={HOP} every={CYCLE} delay={HOP} color={DIAGRAM_KEY} />
      {L.flow.map((d, index) => (
        <DiagramPacket key={d} pathId={path(`flow-${index}`)} seconds={HOP} every={CYCLE} delay={HOP + index * HOP} />
      ))}
    </DiagramCanvas>
  )
}
