import { CheckCircle2 } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { RecordRow, Text } from '@blacksmith/ui-kit'
import type { RoleCapabilitySlug } from '@/api/hooks/organizations'
import { ORG_CAPABILITY_LABELS } from '@blacksmith/common/org'

interface Props {
  slug: RoleCapabilitySlug
}

/** One thing the caller may do, and what it covers. */
export function PermissionRow({ slug }: Props) {
  const { label, description } = ORG_CAPABILITY_LABELS[slug]

  return (
    <RecordRow
      title={label}
      subtitle={
        <Text as="span" display="block" fontSize="13px" color="ink.muted" lineHeight="1.55">
          {description}
        </Text>
      }
      start={
        <Box color="accent.text" display="inline-flex">
          <CheckCircle2 size={16} strokeWidth={2} aria-hidden />
        </Box>
      }
    />
  )
}
