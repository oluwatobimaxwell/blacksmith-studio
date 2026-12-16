import { Flex, Toolbar } from '@blacksmith/ui-kit'
import type { ConversationScreenProps } from '../types'

type DetailPaneProps = Pick<
  ConversationScreenProps,
  'detail' | 'detailHeader' | 'detailHeaderOverlay' | 'onDetailClose'
>

export function DetailPane({ detail, detailHeader, detailHeaderOverlay = false, onDetailClose }: DetailPaneProps) {
  return (
    // `relative` unconditionally — with no offsets it changes
    // nothing, and it is what an overlaid header anchors to.
    <Flex direction="column" h="full" minW={0} position="relative">
      {(detailHeader || onDetailClose) && (
        <Toolbar start={detailHeader} overlay={detailHeaderOverlay} onClose={onDetailClose} closeLabel="Close panel" />
      )}
      <Flex flex={1} minH={0} direction="column" overflowY="auto">
        {detail}
      </Flex>
    </Flex>
  )
}
