import { DescriptionList, Text } from '@blacksmith/ui-kit'
import type { Organization } from '@blacksmith/api'

export interface IdentityMetadataProps {
  organization: Organization
}

/**
 * Read-only metadata — slug + created date. Slug is derived from the
 * name by the backend; admins can't edit it directly. Created date
 * is informational.
 */
export function IdentityMetadata({ organization }: IdentityMetadataProps) {
  return (
    <DescriptionList
      items={[
        {
          label: 'Slug',
          value: (
            <Text fontSize="13px" color="ink" fontFamily="mono">
              {organization.slug}
            </Text>
          ),
        },
        {
          label: 'Created',
          value: (
            <Text fontSize="13px" color="ink">
              {organization.created_at
                ? new Date(organization.created_at).toLocaleDateString(undefined, {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : '—'}
            </Text>
          ),
        },
      ]}
    />
  )
}
