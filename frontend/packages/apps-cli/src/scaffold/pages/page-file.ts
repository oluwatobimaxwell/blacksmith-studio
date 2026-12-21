import type { PageNames } from './page-names.js'

/** A new page's file: a heading to start from, and, for a path with parameters, them read and how to link here. */
export function pageFile(page: PageNames, path: string): string {
  const params = [...path.matchAll(/:([A-Za-z0-9_]+)/g)].map((match) => match[1])
  if (params.length === 0) {
    return `import { Heading, VStack } from '@blacksmith/apps-ui'

export function ${page.component}() {
  return (
    <VStack align="start" spacing="sm" p="lg">
      <Heading size="md">${page.title}</Heading>
    </VStack>
  )
}
`
  }
  const names = params.join(', ')
  return `import { Heading, Text, VStack } from '@blacksmith/apps-ui'
import { useParams } from 'react-router-dom'

/** Link here with \`buildPath(Path.${page.member}, { ${names} })\`. */
export function ${page.component}() {
  const { ${names} } = useParams()

  return (
    <VStack align="start" spacing="sm" p="lg">
      <Heading size="md">${page.title}</Heading>
      <Text variant="muted">{${params[0]}}</Text>
    </VStack>
  )
}
`
}
