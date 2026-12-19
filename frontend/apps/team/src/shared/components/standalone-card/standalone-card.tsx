import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { BrandLockup, Card, Flex } from '@blacksmith/ui-kit'
import type { LucideIcon } from 'lucide-react'

interface StandaloneCardProps {
  icon: LucideIcon
  children: ReactNode
}

/** A page of its own, outside the workspace: one card in the middle of the screen, the brand at its top. */
export function StandaloneCard({ icon: Icon, children }: StandaloneCardProps) {
  return (
    <Box
      w="100vw"
      minH="screen"
      bg="surface.canvas"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px="lg"
      py="xl"
    >
      <Card maxW="480px" w="full" p="xl">
        <Flex direction="column" gap="lg" align="flex-start" w="full">
          <Flex justify="space-between" align="center" w="full" gap="md">
            <BrandLockup size="md" />
            <Flex
              align="center"
              justify="center"
              w="36px"
              h="36px"
              borderRadius="full"
              bg="surface.canvas"
              color="ink.muted"
              flexShrink={0}
            >
              <Icon size={18} strokeWidth={1.6} />
            </Flex>
          </Flex>
          {children}
        </Flex>
      </Card>
    </Box>
  )
}
