/** The flow's own pieces in the kit's colours: its zoom buttons, a stage that opens with a click. */
export const FLOW_MAP_STYLES = {
  '.react-flow__node': { cursor: 'pointer' },
  '.react-flow__controls': { boxShadow: 'none', borderRadius: '8px', overflow: 'hidden' },
  '.react-flow__controls-button': {
    background: 'var(--chakra-colors-surface-paper)',
    borderColor: 'var(--chakra-colors-border)',
    fill: 'var(--chakra-colors-ink-muted)',
  },
  '.react-flow__controls-button:hover': { background: 'var(--chakra-colors-surface-subtle)' },
}
