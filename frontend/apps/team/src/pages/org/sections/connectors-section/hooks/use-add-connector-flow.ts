import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { organizationsConnectorsCatalogueCreateMutation, parseApiError, type CatalogueEntry } from '@blacksmith/api'
import { useConnectorCatalogue, useStartConnectorSignIn, useWorkspaceConnectorMutation } from '@/api/hooks/connectors'
import { leaveForSignIn, returnPath } from '@/features/connectors'
import { useAddConnectorForm } from './use-add-connector-form'

type Step = { kind: 'pick' } | { kind: 'service'; entry: CatalogueEntry } | { kind: 'custom' }

/** Adding a connector: the dialog opens on the services to pick from, or straight on one picked from the page, or on
 *  a server of your own; then only what that one needs. */
export function useAddConnectorFlow(workspaceId: string) {
  const catalogue = useConnectorCatalogue(workspaceId)
  const location = useLocation()
  const addService = useWorkspaceConnectorMutation(workspaceId, organizationsConnectorsCatalogueCreateMutation())
  const signIn = useStartConnectorSignIn()
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<Step>({ kind: 'pick' })
  const [key, setKey] = useState('')
  const restart = () => {
    setStep({ kind: 'pick' })
    setKey('')
    addService.reset()
    signIn.reset()
    custom.reset()
  }
  const close = () => {
    restart()
    setIsOpen(false)
  }
  const custom = useAddConnectorForm(workspaceId, close)
  const entry = step.kind === 'service' ? step.entry : null
  const failed = addService.error ?? signIn.error
  const openOn = (next: Step) => {
    setStep(next)
    setIsOpen(true)
  }
  return {
    isOpen,
    step: step.kind,
    entry,
    entries: catalogue.data ?? [],
    key,
    setKey,
    open: () => openOn({ kind: 'pick' }),
    pick: (picked: CatalogueEntry) => openOn({ kind: 'service', entry: picked }),
    pickCustom: () => openOn({ kind: 'custom' }),
    custom,
    isServiceReady: Boolean(entry && (entry.auth !== 'header' || key.trim())),
    isAddingService: addService.isPending || signIn.isPending || signIn.isSuccess,
    serviceError: failed ? parseApiError(failed).message : '',
    /** A key's service is added here; one its members sign in to, by the admin signing in first. */
    addService: () => {
      if (!entry) return
      if (entry.auth === 'oauth') {
        signIn.mutate(
          { path: { org_id: workspaceId }, body: { catalogue_key: entry.key, return_to: returnPath(location) } },
          { onSuccess: (link) => leaveForSignIn(link.authorize_url) },
        )
        return
      }
      addService.mutate(
        { path: { org_id: workspaceId, key: entry.key }, body: { credential: key } },
        { onSuccess: close },
      )
    },
    /** Back to the services, everything typed dropped. */
    restart,
    close,
  }
}

export type AddConnectorFlow = ReturnType<typeof useAddConnectorFlow>
