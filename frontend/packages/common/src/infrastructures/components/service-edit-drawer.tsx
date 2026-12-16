import { SimpleGrid, VStack } from '@chakra-ui/react'
import { Button, Divider, DrawerPanel, Flex, SwitchField, TextField } from '@blacksmith/ui-kit'
import type { ServiceEditorModel } from '../hooks/use-service-editor'
import { OverrideUnit } from './override-unit'
import { ServicePortsFields } from './service-ports-fields'
import { ServiceSettingsGroup } from './service-settings-group'

/** One service's settings here, beside the page: whether the web reaches it; its ports, where the router sends to and
 *  what it opens on the server; and how many run and how much each may use. */
export function ServiceEditDrawer({ editor }: { editor: ServiceEditorModel }) {
  return (
    <DrawerPanel
      isOpen={editor.isOpen}
      onClose={editor.close}
      eyebrow="Service"
      title={editor.name ?? ''}
      subtitle="Applies from its next deploy, once the page is saved."
      footer={
        <Flex gap="sm" justify="flex-end">
          <Button size="sm" variant="subtle" onClick={editor.close}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" onClick={() => editor.submit()}>
            Done
          </Button>
        </Flex>
      }
    >
      <VStack align="stretch" spacing="xl" divider={<Divider />} py="sm">
        <ServiceSettingsGroup title="Web" description="Whether people reach it in a browser.">
          <SwitchField
            label="Reached by the web"
            helper="At an address of its own, through the router."
            {...editor.register('isOnWeb')}
          />
        </ServiceSettingsGroup>
        <ServiceSettingsGroup
          title="Ports"
          description="Where the router sends traffic, and what it opens on the server."
        >
          <ServicePortsFields editor={editor} />
        </ServiceSettingsGroup>
        <ServiceSettingsGroup
          title="Size"
          description="How many run, and the most each may use. Empty follows the Compose file."
        >
          <SimpleGrid columns={{ base: 1, sm: 3 }} spacing="md">
            <TextField label="Replicas" type="number" placeholder="1" {...editor.register('replicas')} />
            <TextField label="CPUs" type="number" placeholder="No limit" {...editor.register('cpus')} />
            <TextField
              label="Memory"
              type="number"
              placeholder="No limit"
              rightElement={<OverrideUnit>MB</OverrideUnit>}
              {...editor.register('memory')}
            />
          </SimpleGrid>
        </ServiceSettingsGroup>
      </VStack>
    </DrawerPanel>
  )
}
