import { forwardRef } from 'react'
import { Avatar as ChakraAvatar, useImage, type AvatarProps } from '@chakra-ui/react'
import { Skeleton } from '../skeleton'

export {
  AvatarBadge,
  AvatarGroup,
  type AvatarProps,
  type AvatarBadgeProps,
  type AvatarGroupProps,
} from '@chakra-ui/react'

/**
 * A face, or initials without one. While a photo is on its way a
 * skeleton covers the tile, so the initials do not flash up first and
 * then swap; the tile keeps its size, so nothing around it moves.
 */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar({ src, children, ...rest }, ref) {
  const status = useImage({ src })
  const isLoading = Boolean(src) && status === 'loading'

  return (
    <ChakraAvatar ref={ref} src={src} {...rest}>
      {isLoading && (
        <Skeleton position="absolute" inset={0} borderRadius="inherit" aria-hidden data-testid="avatar-loading" />
      )}
      {children}
    </ChakraAvatar>
  )
})
