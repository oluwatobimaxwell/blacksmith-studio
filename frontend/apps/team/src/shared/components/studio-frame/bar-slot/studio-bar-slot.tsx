import { Flex } from '@blacksmith/ui-kit'
import { useStudioBar } from './studio-bar-context'

/** Where the bar shows the open page's title and actions, when the page gives them. */
export function StudioBarSlot() {
  const bar = useStudioBar()
  return (
    <Flex
      ref={bar?.setNode}
      flex={1}
      minW={0}
      align="center"
      justify="space-between"
      gap="md"
      display={bar?.isFilled ? 'flex' : 'none'}
    />
  )
}
