'use client'

import { IconButton, Tooltip } from '@ui-kit/atoms'
import { RotateCcw, RotateCw } from 'lucide-react'
import { SKIP_SECONDS } from '@/lib/playback-rate'

interface Props {
  /** Back or forward. */
  isBack?: boolean
  onSkip: (seconds: number) => void
}

/** A small round button that jumps a recording back or forward by the skip distance. Hidden on phones, to keep the row
 *  slim. */
export function AudioSkipButton({ isBack = false, onSkip }: Props) {
  const label = `${isBack ? 'Back' : 'Forward'} ${SKIP_SECONDS} seconds`
  const Icon = isBack ? RotateCcw : RotateCw
  return (
    <Tooltip label={label} openDelay={300}>
      <IconButton
        aria-label={label}
        icon={<Icon size={14} aria-hidden />}
        variant="ghost"
        size="xs"
        boxSize="28px"
        borderRadius="full"
        color="ink.muted"
        _hover={{ color: 'ink', bg: 'wash.strong' }}
        display={{ base: 'none', sm: 'inline-flex' }}
        onClick={() => onSkip(isBack ? -SKIP_SECONDS : SKIP_SECONDS)}
      />
    </Tooltip>
  )
}
