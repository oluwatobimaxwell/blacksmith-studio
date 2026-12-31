import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { Flex } from '@blacksmith/ui-kit'
import { TopBarFrame } from '../components/top-bar-frame'

/** The pages outside any workspace's sidebar, such as help and the organization page: under the workspace's top bar,
 *  with room around them. */
export function WorkspaceLayout() {
  return (
    <TopBarFrame>
      <Flex direction="column" flex={1} px="xl" py="xxl">
        <RouteOutlet />
      </Flex>
    </TopBarFrame>
  )
}
