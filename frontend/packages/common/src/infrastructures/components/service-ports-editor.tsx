import { VStack } from '@chakra-ui/react'
import { PortEditor, Text } from '@blacksmith/ui-kit'
import { CopyableValue } from '../../environments/tabs/deployment/components/copyable-value'
import type { ServiceEditorModel } from '../hooks/use-service-editor'
import { PORTS_MODE_OPTIONS, portsModeOption } from '../utils/ports-mode-options'
import { CustomPortsEditor } from './custom-ports-editor'
import { ServerPortList } from './server-port-list'

/** The ports a service opens on the server, in a line, edited in a dialog: its Compose file's, a list of its own, or
 *  a free one given at each deploy; and how a variable names the one it opens. */
export function ServicePortsEditor({ editor }: { editor: ServiceEditorModel }) {
  const { portsDialog, portsMode } = editor
  return (
    <PortEditor
      label="On the server"
      helper="Opened on the server itself, to reach it without the router."
      summary={editor.portsLine}
      title={`${editor.name ?? ''}: ports on the server`}
      description="Opened on the server itself, to reach it without the router. Two environments on one server cannot open the same one."
      options={PORTS_MODE_OPTIONS}
      value={portsMode}
      onChange={editor.setPortsMode}
      isOpen={portsDialog.isOpen}
      onOpen={portsDialog.open}
      onCancel={portsDialog.cancel}
      onDone={portsDialog.done}
      footer={
        editor.portReference && (
          <VStack align="stretch" spacing="xs">
            <Text fontSize="12.5px" color="ink.muted">
              In a variable, the port it opens:
            </Text>
            <CopyableValue value={editor.portReference} />
          </VStack>
        )
      }
    >
      {portsMode === 'own' ? (
        <CustomPortsEditor editor={editor} />
      ) : (
        <ServerPortList ports={editor.portPreview} emptyLabel={portsModeOption(portsMode).emptyLabel} />
      )}
    </PortEditor>
  )
}
