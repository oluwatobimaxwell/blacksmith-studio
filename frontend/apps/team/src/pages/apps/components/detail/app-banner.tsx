import { AspectRatio, Image } from '@chakra-ui/react'

/** The one picture across the top of an app's page, rounded, in a hairline edge, cropped to fill. */
export function AppBanner({ url, caption }: { url: string; caption: string }) {
  return (
    <AspectRatio
      ratio={16 / 7}
      borderRadius="xl"
      overflow="hidden"
      bg="surface.raised"
      border="1px solid"
      borderColor="border.subtle"
    >
      <Image src={url} alt={caption} decoding="async" objectFit="cover" />
    </AspectRatio>
  )
}
