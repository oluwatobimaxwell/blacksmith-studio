interface Props {
  /** The id of the path it travels along. */
  pathId: string
  seconds: number
  delay: number
  /** Travels once in every this many seconds, waiting out the rest, so dots on several lines can take turns. Every
   *  `seconds` when left out. */
  every?: number
  color?: string
}

/** A dot travelling along one line of a diagram, over and over. */
export function DiagramPacket({ pathId, seconds, delay, every = seconds, color = 'white' }: Props) {
  const share = seconds / every
  const isWaiting = share < 1
  return (
    <circle
      className="diagram-motion"
      r={3.6}
      fill={color}
      opacity={0}
      style={{ filter: `drop-shadow(0 0 6px ${color})` }}
    >
      <animateMotion
        dur={`${every}s`}
        begin={`${delay}s`}
        repeatCount="indefinite"
        keyPoints={isWaiting ? '0;1;1' : '0;1'}
        keyTimes={isWaiting ? `0;${share};1` : '0;1'}
        calcMode="linear"
      >
        <mpath href={`#${pathId}`} />
      </animateMotion>
      <animate
        attributeName="opacity"
        values={isWaiting ? '0;1;1;0;0' : '0;1;1;0'}
        keyTimes={isWaiting ? `0;${share * 0.1};${share * 0.85};${share};1` : '0;0.1;0.85;1'}
        dur={`${every}s`}
        begin={`${delay}s`}
        repeatCount="indefinite"
      />
    </circle>
  )
}
