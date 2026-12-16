import { ArrowUpRight, Github } from 'lucide-react'
import { Box, Flex, HStack, Image, VStack } from '@chakra-ui/react'
import { Avatar, Link as UiLink, Surface, Text } from '@blacksmith/ui-kit'
import type { ProjectTemplate } from '@blacksmith/api'

interface TemplateCardProps {
  template: ProjectTemplate
}

export function TemplateCard({ template }: TemplateCardProps) {
  return (
    <Surface borderRadius="md" p="lg">
      <Flex align="flex-start" gap="md">
        <TemplateMark template={template} />
        <VStack align="flex-start" spacing="sm" flex={1} minW={0}>
          <Text variant="eyebrow">Forked from</Text>
          <HStack spacing="sm" align="baseline" wrap="wrap">
            <Text fontSize="14px" color="ink" fontWeight="medium">
              {template.name}
            </Text>
            {template.stack && (
              <Text fontSize="12px" color="ink.muted">
                {template.stack}
              </Text>
            )}
          </HStack>
          {template.description && (
            <Text fontSize="12.5px" color="ink.muted" noOfLines={2}>
              {template.description}
            </Text>
          )}
          {template.source_repo_full_name && (
            <UiLink
              href={`https://github.com/${template.source_repo_full_name}`}
              isExternal
              fontSize="12px"
              color="ink.muted"
              _hover={{ color: 'accent' }}
              mt="sm"
            >
              <HStack as="span" spacing="sm" align="center">
                <Github size={11} aria-hidden />
                <Text as="span" fontFamily="mono" fontSize="12px">
                  {template.source_repo_full_name}
                </Text>
                <ArrowUpRight size={11} aria-hidden />
              </HStack>
            </UiLink>
          )}
        </VStack>
      </Flex>
    </Surface>
  )
}

function TemplateMark({ template }: { template: ProjectTemplate }) {
  if (template.logo_url) {
    return (
      <Box
        w="40px"
        h="40px"
        borderRadius="md"
        overflow="hidden"
        bg="surface.canvas"
        border="1px solid"
        borderColor="border.subtle"
        flexShrink={0}
      >
        <Image src={template.logo_url} alt="" w="full" h="full" objectFit="cover" />
      </Box>
    )
  }
  return <Avatar size="md" name={template.name} />
}
