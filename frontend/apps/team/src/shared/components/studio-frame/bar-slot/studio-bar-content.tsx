import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Flex, Text } from '@blacksmith/ui-kit'
import { useStudioBar } from './studio-bar-context'

interface Props {
  title: string
  /** On the right of the bar, before its own buttons. */
  actions?: ReactNode
}

/** A page's title and actions, drawn in the studio's bar in place of a second bar of the page's own. */
export function StudioBarContent({ title, actions }: Props) {
  const bar = useStudioBar()
  const setFilled = bar?.setFilled

  useEffect(() => {
    setFilled?.(true)
    return () => setFilled?.(false)
  }, [setFilled])

  if (!bar?.node) return null
  return createPortal(
    <>
      <Text fontSize="14px" fontWeight={600} color="ink" noOfLines={1} title={title} minW={0}>
        {title}
      </Text>
      {actions && <Flex flexShrink={0}>{actions}</Flex>}
    </>,
    bar.node,
  )
}
