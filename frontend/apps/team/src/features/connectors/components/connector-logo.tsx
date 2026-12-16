import { Flex } from '@chakra-ui/react'
import { connectorMark } from '../utils'

const SIDE = {
  xs: { box: '18px', icon: 11 },
  sm: { box: '32px', icon: 16 },
  md: { box: '44px', icon: 22 },
  lg: { box: '56px', icon: 28 },
} as const

interface Props {
  catalogueKey?: string | null
  size?: keyof typeof SIDE
}

/** A connector's logo on a white tile, the way integrations are shown: the same in light and dark, so a service's
 *  own colours read true. */
export function ConnectorLogo({ catalogueKey, size = 'md' }: Props) {
  const mark = connectorMark(catalogueKey)
  const side = SIDE[size]
  return (
    <Flex
      boxSize={side.box}
      flexShrink={0}
      align="center"
      justify="center"
      borderRadius={size === 'xs' ? 'sm' : 'lg'}
      bg="white"
      borderWidth="1px"
      borderColor="blackAlpha.100"
      boxShadow="xs"
      color="gray.700"
      aria-hidden
    >
      {mark.kind === 'brand' ? (
        <mark.Icon color="default" size={side.icon} />
      ) : (
        <mark.Icon size={side.icon - 2} strokeWidth={1.75} />
      )}
    </Flex>
  )
}
