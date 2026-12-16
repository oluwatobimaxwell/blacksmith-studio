import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { BAR_HEIGHT, BarIconButton } from '@/shared/components/studio-frame'

interface Props {
  title: string
  /** Under the title, such as where the session stands. */
  subtitle?: ReactNode
  /** Where leaving goes, said on the way back: "Back to S1-001". */
  backLabel: string
  onBack: () => void
  /** Before the way back, such as the switch for a chat's sidebar. */
  leading?: ReactNode
  /** At the bar's right end. */
  children?: ReactNode
}

/** Across the top of the studio: the way back and the title, with what the screen puts before and after them. */
export function StudioBarFrame({ title, subtitle, backLabel, onBack, leading, children }: Props) {
  return (
    <Flex
      as="header"
      h={BAR_HEIGHT}
      flexShrink={0}
      align="center"
      gap={{ base: 'xs', md: 'md' }}
      px={{ base: 'xs', md: 'md' }}
      bg="surface.canvas"
      borderBottomWidth="1px"
      borderColor="border.subtle"
    >
      {leading}
      <BarIconButton label={backLabel} icon={<ArrowLeft size={17} />} onClick={onBack} />
      <Flex direction="column" justify="center" gap="2px" minW={0} flex={1}>
        <Text fontSize={{ base: '13.5px', md: '14.5px' }} fontWeight={600} color="ink" noOfLines={1} title={title}>
          {title}
        </Text>
        {subtitle}
      </Flex>
      {children}
    </Flex>
  )
}
