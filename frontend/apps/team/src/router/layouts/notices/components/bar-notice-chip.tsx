import type { ReactNode } from 'react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import {
  BANNER_VARIANTS,
  IconButton,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Text,
  type BannerVariant,
} from '@blacksmith/ui-kit'

interface Props {
  variant: BannerVariant
  leading: ReactNode
  title: string
  description?: string
  actions: ReactNode
}

/** A notice folded to its face or icon beside the bar's buttons, opening to what it says and offers. */
export function BarNoticeChip({ variant, leading, title, description, actions }: Props) {
  const tone = BANNER_VARIANTS[variant]
  return (
    <Popover placement="bottom-end" isLazy>
      <PopoverTrigger>
        <IconButton
          aria-label={title}
          icon={
            <Box as="span" display="flex">
              {leading}
            </Box>
          }
          variant="subtle"
          size="sm"
          borderRadius="full"
          bg={tone.bg}
          border="1px solid"
          borderColor={tone.border}
          color={tone.iconColor}
        />
      </PopoverTrigger>
      <PopoverContent w="320px" borderColor="border.subtle" boxShadow="lg">
        <PopoverBody p="md">
          <VStack align="stretch" spacing="sm">
            <Text fontSize="14px" fontWeight={600}>
              {title}
            </Text>
            {description && (
              <Text fontSize="13px" color="ink.muted">
                {description}
              </Text>
            )}
            <HStack justify="flex-end" spacing="xs" pt="xs">
              {actions}
            </HStack>
          </VStack>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  )
}
