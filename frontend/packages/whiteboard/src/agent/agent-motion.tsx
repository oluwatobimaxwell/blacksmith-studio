/** How the agent's parts move: new elements fade in, touched ones show an outline that fades, nothing moves when the
 *  person asks for less motion. Drawn once in the board's definitions. */
export function AgentMotion() {
  return (
    <style>{`
      @keyframes agent-appear { from { opacity: 0 } to { opacity: 1 } }
      @keyframes agent-mark { 0%, 60% { opacity: 1 } 100% { opacity: 0 } }
      .agent-appear { animation: agent-appear 400ms ease-out both }
      .agent-mark { animation: agent-mark 2400ms ease-out both }
      .agent-cursor { transition: transform 450ms cubic-bezier(0.2, 0.8, 0.2, 1) }
      @media (prefers-reduced-motion: reduce) {
        .agent-appear, .agent-mark { animation: none }
        .agent-mark { opacity: 0 }
        .agent-cursor { transition: none }
      }
    `}</style>
  )
}
