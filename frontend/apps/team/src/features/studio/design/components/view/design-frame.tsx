import { Box } from '@chakra-ui/react'
import { ScreenFrame } from '@/shared/components/screen-frame'
import type { DesignViewState } from '../../hooks/use-design-view'
import type { FrameAgent } from '../../hooks/use-frame-agent'
import { useFrameNavigation } from '../../hooks/use-frame-navigation'
import { DESIGN_FRAME_ATTRIBUTE } from '../../utils/snip'

/** The test environment, at the width picked, on the canvas. The site is the team's own, so it runs as it would in a
 *  tab of its own: scripts, its own storage, forms and popups. A page that loads our snip script answers when it loads.
 *  Reloading mounts it again, at wherever the page is. */
export function DesignFrame({ view, agent }: { view: DesignViewState; agent: FrameAgent }) {
  const src = useFrameNavigation(agent, view.address)
  return (
    <ScreenFrame widthPx={view.widthPx}>
      <Box
        as="iframe"
        ref={agent.frame}
        onLoad={agent.onLoad}
        src={src}
        title="Test environment"
        {...{ [DESIGN_FRAME_ATTRIBUTE]: '' }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
        referrerPolicy="no-referrer"
        flex={1}
        w="full"
        bg="white"
      />
    </ScreenFrame>
  )
}
