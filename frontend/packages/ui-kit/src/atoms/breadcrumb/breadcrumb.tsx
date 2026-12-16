import {
  Breadcrumb as ChakraBreadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  type BreadcrumbItemProps,
  type BreadcrumbLinkProps,
  type BreadcrumbProps as ChakraBreadcrumbProps,
  type BreadcrumbSeparatorProps,
} from '@chakra-ui/react'
import { ChevronRight } from 'lucide-react'
import type { ElementType, ReactNode } from 'react'

const DEFAULT_SEPARATOR = <ChevronRight size={12} strokeWidth={2} />

/**
 * A crumb is one label. It breaks between crumbs, never inside one.
 *
 * The default flex item shrinks, so a deep trail of written labels
 * ("Frontend Engineering › The language underneath › Closures and stale
 * captures") squeezed every crumb until each wrapped onto two lines —
 * five stacked two-line fragments separated by chevrons, which reads as
 * a broken layout rather than as a path.
 *
 * The cap is what keeps that from turning into one very long row: past
 * it a label ellipsises, with the full text on `title`. Generous
 * enough that ordinary crumbs never reach it.
 */
const CRUMB = {
  display: 'inline-block',
  maxW: '30ch',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap' as const,
  verticalAlign: 'bottom',
}

/** Wrap between crumbs instead of shrinking them, and keep the rows
 *  legible when it happens. */
const LIST = {
  ol: { flexWrap: 'wrap', rowGap: '2px' },
}

/** `title` only helps when the label is text — a node has no string to
 *  fall back to, and `[object Object]` would be worse than nothing. */
function titleOf(label: ReactNode): string | undefined {
  return typeof label === 'string' ? label : undefined
}

export interface BreadcrumbItemData {
  label: ReactNode
  /**
   * Destination URL. Omit on the last (current) item — it renders as
   * plain text and is marked `aria-current="page"`.
   */
  to?: string
}

export interface BreadcrumbProps extends Omit<ChakraBreadcrumbProps, 'children'> {
  /**
   * Items-based shorthand API. When provided, the kit renders the
   * `BreadcrumbItem`/`BreadcrumbLink` composition for you. Falls back
   * to `children` for advanced cases.
   */
  items?: BreadcrumbItemData[]
  children?: ReactNode
  /**
   * Component used to render link items. Defaults to a plain `<a>`
   * (full-page navigation). Pass `Link` from react-router for
   * client-side routing — links receive `to` instead of `href`.
   */
  linkAs?: ElementType
}

export function Breadcrumb({ items, children, linkAs, separator = DEFAULT_SEPARATOR, ...rest }: BreadcrumbProps) {
  if (children !== undefined && children !== null) {
    return (
      <ChakraBreadcrumb separator={separator} {...rest}>
        {children}
      </ChakraBreadcrumb>
    )
  }

  if (!items?.length) {
    return null
  }

  return (
    <ChakraBreadcrumb separator={separator} sx={LIST} {...rest}>
      {items.map((item, index) => {
        const isCurrent = !item.to || index === items.length - 1
        return (
          <BreadcrumbItem key={index} isCurrentPage={isCurrent} minW={0}>
            {item.to ? (
              <BreadcrumbLink
                {...CRUMB}
                title={titleOf(item.label)}
                {...(linkAs ? { as: linkAs, to: item.to } : { href: item.to })}
              >
                {item.label}
              </BreadcrumbLink>
            ) : (
              <BreadcrumbLink as="span" {...CRUMB} title={titleOf(item.label)} _hover={{ textDecoration: 'none' }}>
                {item.label}
              </BreadcrumbLink>
            )}
          </BreadcrumbItem>
        )
      })}
    </ChakraBreadcrumb>
  )
}

export { BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator }
export type { BreadcrumbItemProps, BreadcrumbLinkProps, BreadcrumbSeparatorProps }
