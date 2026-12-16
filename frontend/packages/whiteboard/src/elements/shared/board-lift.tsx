/** The soft shadows elements lift off the board with, defined once for the whole drawing: a faint one for blocks and
 *  tables, a fuller one for notes. */
export function BoardLift() {
  return (
    <>
      <filter id="board-lift" x="-10%" y="-10%" width="120%" height="140%">
        <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#000" floodOpacity="0.06" />
      </filter>
      <filter id="note-lift" x="-15%" y="-15%" width="130%" height="150%">
        <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor="#000" floodOpacity="0.08" />
        <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000" floodOpacity="0.10" />
      </filter>
    </>
  )
}
