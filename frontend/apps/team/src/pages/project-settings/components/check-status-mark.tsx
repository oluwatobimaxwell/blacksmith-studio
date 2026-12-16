import { AlertCircle, Check, Loader } from 'lucide-react'
import { Flex } from '@blacksmith/ui-kit'
import type { CheckState } from '../utils/check-state'

/** A check's mark: a filled tick once it passes, a warning while it fails, and a slow spin while it runs. */
export function CheckStatusMark({ status }: { status: CheckState }) {
  if (status === 'ok') {
    return (
      <Flex
        w="18px"
        h="18px"
        bg="accent"
        color="surface.paper"
        borderRadius="full"
        align="center"
        justify="center"
        flexShrink={0}
        mt="2px"
      >
        <Check size={11} strokeWidth={3} aria-hidden />
      </Flex>
    )
  }
  return (
    <Flex
      w="18px"
      h="18px"
      color={status === 'fail' ? 'warning' : 'ink.faint'}
      align="center"
      justify="center"
      flexShrink={0}
      mt="2px"
    >
      {status === 'fail' ? (
        <AlertCircle size={16} aria-hidden />
      ) : (
        <Loader size={14} aria-hidden style={{ animation: 'spin 1.4s linear infinite' }} />
      )}
    </Flex>
  )
}
