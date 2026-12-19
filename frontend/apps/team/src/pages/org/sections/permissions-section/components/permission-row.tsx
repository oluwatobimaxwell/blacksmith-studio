import { CheckCircle2 } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { RecordRow, Text } from '@blacksmith/ui-kit'
interface Props {
  label: string
  description: string
}

/** One thing the caller may do, and what it covers. */
export function PermissionRow({ label, description }: Props) {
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
