import { Text } from '@blacksmith/ui-kit'
import type { SearchMeta } from '../../queries/search'

const TONE_COLOR: Record<NonNullable<SearchMeta['tone']>, string> = {
  neutral: 'ink.faint',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
}

/**
 * Status as coloured text, not as a chip.
 *
 * One pill per row turns a result list into a column of boxes, and
 * the boxes end up louder than the titles they are describing. The
 * colour alone carries the state; the chrome was never doing work.
 */
export function MetaTag({ meta }: { meta: SearchMeta }) {
  return (
    <Text
      as="span"
      fontSize="11.5px"
      fontWeight={500}
      color={TONE_COLOR[meta.tone ?? 'neutral']}
      whiteSpace="nowrap"
      flexShrink={0}
    >
      {meta.label}
    </Text>
  )
}
