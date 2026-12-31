import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Page, PageHeader, type BreadcrumbItemData, type PageProps } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useOrgContext } from './org-context'

export interface OrgSectionPageProps extends Omit<
  PageProps,
  'breadcrumbItems' | 'breadcrumbLinkAs' | 'eyebrow' | 'title' | 'header'
> {
  title: string
  /** Beside the title, inside the heading — e.g. a status badge. */
  titleAfter?: ReactNode
  /** Right-aligned page-header actions — e.g. an "Invite manager"
   *  button, which rides the header and lines up with the title. */
  actions?: ReactNode
  /** Extra crumbs between the org name and the current section — used
   *  by sub-sections (e.g. member-detail sits under Members). */
  parentCrumbs?: BreadcrumbItemData[]
}

/**
 * Shell for every section under `/:workspaceId/org` — reads the org
 * off `OrgContext` and wires up the `[Org name] → [Section]`
 * breadcrumb. Sub-sections can splice extra crumbs in between via
 * `parentCrumbs`.
 *
 * No eyebrow over the title. Every page in here carried the word
 * "Organisation" above its name, one line under a rail whose first
 * two lines are "Organisation" and the organisation's name — a label
 * that repeats what is already on screen is furniture.
 */
export function OrgSectionPage({
  title,
  titleAfter,
  description,
  actions,
  parentCrumbs,
  children,
  ...rest
}: OrgSectionPageProps) {
  const { organization, workspaceId } = useOrgContext()
  const p = useBuildPath()

  const header = (
    <PageHeader
      title={
        titleAfter ? (
          <>
            {title}{' '}
            <Box as="span" display="inline-flex" verticalAlign="middle" ml="xs">
              {titleAfter}
            </Box>
          </>
        ) : (
          title
        )
      }
      description={description}
      actions={actions}
    />
  )

  return (
    <Page
      breadcrumbItems={[
        {
          label: organization.name,
          to: p.build(Path.Overview, { workspaceId }),
        },
        ...(parentCrumbs ?? []),
        { label: title },
      ]}
      breadcrumbLinkAs={Link}
      header={header}
      {...rest}
    >
      {children}
    </Page>
  )
}
