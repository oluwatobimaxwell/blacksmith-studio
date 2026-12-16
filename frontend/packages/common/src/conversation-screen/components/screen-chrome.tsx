import { BrandLockup, Flex, Text } from '@blacksmith/ui-kit'
import type { ConversationScreenProps } from '../types'

type ScreenChromeProps = Pick<ConversationScreenProps, 'brand' | 'title' | 'eyebrow'>

export function ScreenChrome({ brand = <BrandLockup size="sm" />, title, eyebrow }: ScreenChromeProps) {
  const resolvedTitle =
    typeof title === 'string' ? (
      <Text as="span" fontSize="14px" color="ink" fontWeight={500} noOfLines={1}>
        {title}
      </Text>
    ) : (
      title
    )

  return (
    <>
      {brand}
      {resolvedTitle && (
        <>
          {brand && (
            <Text as="span" fontSize="14px" color="ink.faint" flexShrink={0}>
              /
            </Text>
          )}
          <Flex minW={0}>{resolvedTitle}</Flex>
        </>
      )}
      {eyebrow && (
        <Text
          as="span"
          variant="eyebrow"
          color="accent.text"
          ml="sm"
          flexShrink={0}
          textOverflow="ellipsis"
          whiteSpace="nowrap"
        >
          {eyebrow}
        </Text>
      )}
    </>
  )
}
