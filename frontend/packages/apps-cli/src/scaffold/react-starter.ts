import { jsonFile } from './json-file.js'
import { starterManifest } from './starter-manifest.js'
import { starterPackage } from './starter-package.js'
import { starterServer } from './starter-server.js'
import { agentsGuide } from './agents-guide.js'
import { STARTER_GITIGNORE } from './starter-gitignore.js'

/** What a React app's screens import. */
const SCREEN_PACKAGES = {
  '@blacksmith/apps-react': '^0.1.0',
  '@blacksmith/apps-ui': '^0.1.0',
  '@blacksmith/apps-sdk': '^0.1.0',
  '@chakra-ui/react': '^2.8.0',
  '@emotion/react': '^11.11.0',
  '@emotion/styled': '^11.11.0',
  '@tanstack/react-query': '^5.90.0',
  'framer-motion': '^11.0.0',
  react: '^19.1.0',
  'react-dom': '^19.1.0',
  'react-router-dom': '^7.18.8',
}
const TYPE_PACKAGES = { '@types/react': '^19.1.0', '@types/react-dom': '^19.1.0', typescript: '^5.6.0' }

/** `init`: a new app with its screen in React and TypeScript, on Studio's UI kit, and a typed backend. */
export class ReactStarter {
  static files(id: string, name: string): Record<string, string> {
    return {
      'manifest.json': starterManifest(id, name, 'server/index.ts'),
      'package.json': starterPackage(id, SCREEN_PACKAGES, TYPE_PACKAGES),
      'tsconfig.json': jsonFile({
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        },
        include: ['ui', 'server'],
      }),
      'ui/index.html': `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="main.tsx"></script>
  </body>
</html>
`,
      'ui/main.tsx': `import { renderApp } from '@blacksmith/apps-react'
import { App } from './app'

renderApp(App)
`,
      'ui/app.tsx': `import { useStudio } from '@blacksmith/apps-react'
import { Heading, Skeleton, Text, VStack } from '@blacksmith/apps-ui'

export function App() {
  const studio = useStudio()
  const tickets = studio.useGetTickets({ is_open: true })

  return (
    <VStack align="start" spacing="sm" p="lg">
      <Heading size="md">${name}</Heading>
      <Skeleton isLoaded={!tickets.isPending}>
        <Text variant="muted">This project has {tickets.data?.count ?? 0} open tickets.</Text>
      </Skeleton>
    </VStack>
  )
}
`,
      'server/index.ts': starterServer(),
      'AGENTS.md': agentsGuide(name, 'react'),
      '.gitignore': STARTER_GITIGNORE,
    }
  }
}
