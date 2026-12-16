import { ArrowLeft, Plug } from 'lucide-react'
import { Button, Dialog } from '@blacksmith/ui-kit'
import type { AddConnectorFlow } from '../hooks'
import { ServiceGrid } from './service-grid'
import { CustomConnectorForm } from './custom-connector-form'
import { ServiceKeyForm } from './service-key-form'

interface Props {
  flow: AddConnectorFlow
}

/** Adding a connector: pick a popular service, or a server of your own, then give only what it needs. The server is
 *  asked for its tools before the connector is kept, so one that cannot be reached, or turns the key down, says so
 *  here. */
export function AddConnectorDialog({ flow }: Props) {
  const back = (
    <Button variant="subtle" leftIcon={<ArrowLeft size={14} aria-hidden />} onClick={flow.restart} mr="auto">
      Back
    </Button>
  )
  const footer =
    flow.step === 'service' ? (
      <>
        {back}
        <Button
          variant="primary"
          isDisabled={!flow.isServiceReady}
          isLoading={flow.isAddingService}
          onClick={flow.addService}
        >
          {flow.entry?.auth === 'oauth' ? `Sign in to ${flow.entry.name}` : `Connect ${flow.entry?.name}`}
        </Button>
      </>
    ) : flow.step === 'custom' ? (
      <>
        {back}
        <Button
          variant="primary"
          isDisabled={!flow.custom.isReady}
          isLoading={flow.custom.isAdding}
          onClick={flow.custom.submit}
        >
          {flow.custom.values.auth === 'oauth' ? 'Sign in and add' : 'Add connector'}
        </Button>
      </>
    ) : undefined
  return (
    <Dialog
      isOpen={flow.isOpen}
      onClose={flow.close}
      size={flow.step === 'pick' ? '3xl' : 'lg'}
      icon={<Plug size={18} aria-hidden />}
      title={flow.step === 'custom' ? 'Add a custom MCP server' : 'Add a connector'}
      description={
        flow.step === 'pick'
          ? 'Pick a service your agents can use, or connect a server of your own. Each project turns it on for its agents.'
          : 'Its tools are listed before it is added, so a key that does not work is caught now.'
      }
      footer={footer}
    >
      {flow.step === 'pick' && <ServiceGrid entries={flow.entries} onPick={flow.pick} onPickCustom={flow.pickCustom} />}
      {flow.step === 'service' && flow.entry && (
        <ServiceKeyForm entry={flow.entry} value={flow.key} onChange={flow.setKey} error={flow.serviceError} />
      )}
      {flow.step === 'custom' && <CustomConnectorForm form={flow.custom} />}
    </Dialog>
  )
}
