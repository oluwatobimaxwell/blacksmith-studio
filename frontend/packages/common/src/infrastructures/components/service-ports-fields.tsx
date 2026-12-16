import { VStack } from '@chakra-ui/react'
import type { ServiceEditorModel } from '../hooks/use-service-editor'
import { ServicePortsEditor } from './service-ports-editor'
import { WebPortEditor } from './web-port-editor'

/** Its ports together: where the router sends its web traffic, when the web reaches it, and what it opens on the
 *  server itself. */
export function ServicePortsFields({ editor }: { editor: ServiceEditorModel }) {
  return (
    <VStack align="stretch" spacing="lg">
      {editor.isOnWeb && <WebPortEditor editor={editor} />}
      <ServicePortsEditor editor={editor} />
    </VStack>
  )
}
