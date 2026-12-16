import { ExternalLink, Globe } from 'lucide-react'
import { Flex, Link, Text } from '@blacksmith/ui-kit'

/** A site's address, opened in a tab of its own. */
export function SiteAddress({ url }: { url: string }) {
  return (
    <Flex align="center" gap="xs" minW={0} color="ink.muted">
      <Globe size={13} aria-hidden style={{ flexShrink: 0 }} />
      <Link href={url} isExternal fontFamily="mono" fontSize="12px" color="ink" noOfLines={1} minW={0}>
        {url.replace(/^https?:\/\//, '')}
      </Link>
      <ExternalLink size={11} aria-hidden style={{ flexShrink: 0 }} />
      <Text as="span" srOnly>
        opens in a new tab
      </Text>
    </Flex>
  )
}
