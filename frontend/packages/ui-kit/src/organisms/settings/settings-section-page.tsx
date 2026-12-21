import type { ElementType, ReactNode } from 'react'
import { VisuallyHidden } from '@chakra-ui/react'
import { Breadcrumb, type BreadcrumbItemData } from '../../atoms/breadcrumb'
import { Flex } from '../../atoms/flex'
import { Heading } from '../../atoms/heading'
import { Skeleton } from '../../atoms/skeleton'
import { Text } from '../../atoms/text'
import { useIsInPageRail } from '../../layouts/page/page-rail-context'

interface SettingsSectionPageProps {
  /** Above the title, for a section opened from another: the way back up, the last crumb being this one. */
  breadcrumbItems?: BreadcrumbItemData[]
  /** What renders the crumbs' links: react-router's `Link` for client-side routing. Defaults to `<a>`. */
  breadcrumbLinkAs?: ElementType
  title: ReactNode
  description?: ReactNode
  /** Right-aligned slot in the header (e.g. a top-level action button). */
  actions?: ReactNode
  /** Pinned to the bottom of the scroll container — e.g. a sticky save bar. */
  footer?: ReactNode
  /** When true, renders {@link loadingState} (or a default skeleton). */
  isLoading?: boolean
  /** Custom skeleton to render while loading. Defaults to a generic shape. */
  loadingState?: ReactNode
  /** Caps the heading and content to a page's measure, centred; the footer still spans the whole width. Unset, it
   *  fills it. Inside a `Page`, whose rail already sets the width and padding, neither is added. */
  contentMaxW?: string
  /** Where the page's own head already names the section, as its tab: the title is left to screen readers, and only
   *  the actions keep their row. */
  isTitleHidden?: boolean
  children: ReactNode
}

export function SettingsSectionPage({
  breadcrumbItems,
  breadcrumbLinkAs,
  title,
  description,
  actions,
  footer,
  isLoading,
  loadingState,
  contentMaxW,
  isTitleHidden = false,
  children,
}: SettingsSectionPageProps) {
  const isInPageRail = useIsInPageRail()
  return (
    <Flex direction="column" minH="full" flex={1}>
      <Flex
        direction="column"
        gap="xl"
        px={isInPageRail ? 0 : { base: 'lg', md: 'xl' }}
        pt={isInPageRail ? 0 : 'xl'}
        pb="xl"
        flex={1}
        w="full"
        maxW={isInPageRail ? undefined : contentMaxW}
        mx="auto"
      >
        {isTitleHidden ? (
          <>
            <VisuallyHidden>
              <Heading as="h2">{title}</Heading>
            </VisuallyHidden>
            {actions && <Flex justify="flex-end">{actions}</Flex>}
          </>
        ) : (
          <Flex direction="column" gap="sm">
            {breadcrumbItems?.length ? (
              <Breadcrumb items={breadcrumbItems} linkAs={breadcrumbLinkAs} fontSize="13px" />
            ) : null}
            <Flex direction={{ base: 'column', md: 'row' }} align="flex-start" justify="space-between" gap="md">
              <Flex direction="column" align="flex-start" gap="xs" flex={1} minW={0}>
                <Heading as="h2" size="lg" lineHeight="1.2">
                  {title}
                </Heading>
                {description && (
                  <Text fontSize="14px" color="ink.muted" lineHeight="1.55" maxW="56ch">
                    {description}
                  </Text>
                )}
              </Flex>
              {actions && <Flex flexShrink={0}>{actions}</Flex>}
            </Flex>
          </Flex>
        )}
        {isLoading ? (loadingState ?? <DefaultSkeleton />) : children}
      </Flex>
      {!isLoading && footer}
    </Flex>
  )
}

function DefaultSkeleton() {
  return (
    <Flex direction="column" gap="lg">
      <Skeleton height="86px" />
      <Skeleton height="130px" />
      <Skeleton height="60px" />
    </Flex>
  )
}
