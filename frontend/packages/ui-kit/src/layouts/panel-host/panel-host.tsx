import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Flex } from '../../atoms/flex'
import { SplitScreen } from '../split-screen'
import { PanelHostContext, type HostedPanelSpec, type PanelHostValue } from './panel-host-context'

const DEFAULT_WIDTH = { base: '100%', md: '420px', xl: '520px' }

interface Props {
  /** The frame the panel opens beside: its bar, rail and page. */
  children: ReactNode
  /** The panel's header height, to line up with the frame's bar. */
  headerHeight?: string
}

/**
 * A frame's side panel, the whole height of the frame, beside its bar and page alike. Whatever
 * opens a `HostedPanel` inside it draws there: a page's detail, or a panel the bar opens. Of those
 * open, the one opened last shows; closing it brings back the one under it.
 */
export function PanelHost({ children, headerHeight }: Props) {
  const [open, setOpen] = useState<{ id: string; spec: HostedPanelSpec }[]>([])
  const [target, setTarget] = useState<HTMLElement | null>(null)

  const claim = useCallback((id: string, spec: HostedPanelSpec) => {
    setOpen((current) => {
      const index = current.findIndex((entry) => entry.id === id)
      if (index === -1) return [...current, { id, spec }]
      const next = [...current]
      next[index] = { id, spec }
      return next
    })
  }, [])
  const release = useCallback((id: string) => {
    setOpen((current) =>
      current.some((entry) => entry.id === id) ? current.filter((entry) => entry.id !== id) : current,
    )
  }, [])

  const active = open[open.length - 1]
  const value: PanelHostValue = useMemo(
    () => ({ target, activeId: active?.id ?? null, headerHeight, claim, release }),
    [target, active?.id, headerHeight, claim, release],
  )

  return (
    <PanelHostContext.Provider value={value}>
      <SplitScreen
        flex={1}
        minH={0}
        h="full"
        isOpen={Boolean(active)}
        rightWidth={active?.spec.width ?? DEFAULT_WIDTH}
        rightBg={active?.spec.bg ?? 'surface.panel'}
        persistWidthKey={active?.spec.persistWidthKey}
        right={<Flex ref={setTarget} direction="column" h="full" minW={0} />}
      >
        {children}
      </SplitScreen>
    </PanelHostContext.Provider>
  )
}
