import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Flex, Text } from '@blacksmith/ui-kit'
import { BarTrailLink } from './bar-trail-link'
import { useStudioBar } from './studio-bar-context'

interface Props {
  title: string
  /** Where the page sits, before its title, each a way back: "Work / Sprint 7". */
  trail?: readonly { label: string; to: string }[]
  /** On the right of the bar, before its own buttons. */
  actions?: ReactNode
}

/** A page's title, where it sits and its actions, drawn in the studio's bar in place of a second bar of the page's
 *  own. */
export function StudioBarContent({ title, trail = [], actions }: Props) {
  const bar = useStudioBar()
  const setFilled = bar?.setFilled

  useEffect(() => {
    setFilled?.(true)
    return () => setFilled?.(false)
  }, [setFilled])

  if (!bar?.node) return null
  return createPortal(
    <>
      <Flex align="center" gap="6px" minW={0}>
        {trail.map((step) => (
          <BarTrailLink key={step.to} label={step.label} to={step.to} />
        ))}
        <Text fontSize="14px" fontWeight={600} color="ink" noOfLines={1} title={title} minW={0}>
          {title}
        </Text>
      </Flex>
      {actions && <Flex flexShrink={0}>{actions}</Flex>}
    </>,
    bar.node,
  )
}
