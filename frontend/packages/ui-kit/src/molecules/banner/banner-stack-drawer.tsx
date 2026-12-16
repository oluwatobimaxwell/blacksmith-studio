import { Box, Flex } from '@chakra-ui/react'
import { DrawerPanel } from '../drawer-panel'
import { Banner } from './banner'
import type { StackedBanner } from './use-banner-stack'

interface BannerStackDrawerProps {
  /** Most pressing first. */
  banners: StackedBanner[]
  isOpen: boolean
  onClose: () => void
}

/** Every notice in the stack, each in full with its own action and, where it has one, its dismiss. Taking an action
 *  closes the drawer, since it usually leads somewhere else. */
export function BannerStackDrawer({ banners, isOpen, onClose }: BannerStackDrawerProps) {
  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      eyebrow="Notices"
      title="What needs you"
      subtitle="The most pressing first."
    >
      <Flex direction="column" gap="md">
        {banners.map(({ id, props }) => (
          <Banner
            key={id}
            {...props}
            surface="card"
            announce={false}
            action={
              props.action && (
                <Box as="span" display="contents" onClick={onClose}>
                  {props.action}
                </Box>
              )
            }
          />
        ))}
      </Flex>
    </DrawerPanel>
  )
}
