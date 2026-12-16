import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { serviceReference } from '../../variables/utils/reference-catalog'
import type { EnvironmentOverridesModel } from './use-environment-overrides'
import { useEditDialog } from './use-edit-dialog'
import { ownPortPreview, portsModeLine } from '../utils/ports-mode-line'
import { portPairsProblem, portRowsText } from '../utils/port-pairs'
import { serverPortPreview } from '../utils/server-port-preview'
import { serviceEditValues, type ServiceEditValues, type WebPortMode } from '../utils/service-edit-values'
import { webPortLine } from '../utils/web-port-options'

const NO_FILE = { port: null, ports: [] }

/** Editing one service in a drawer: opened on it with how it runs now, its ports in a dialog over it, and applied to
 *  the page's form when done. */
export function useServiceEditor(overrides: EnvironmentOverridesModel) {
  const [name, setName] = useState<string | null>(null)
  const form = useForm<ServiceEditValues>({ defaultValues: serviceEditValues(undefined, undefined, NO_FILE) })
  const portRows = useFieldArray({ control: form.control, name: 'portRows' })
  const file = name === null ? NO_FILE : overrides.serviceOf(name).file
  const portsMode = form.watch('portsMode')
  const webPortMode = form.watch('webPortMode')
  const webPort = form.watch('port')
  const portPreview = portsMode === 'own' ? ownPortPreview(form.watch('portRows')) : serverPortPreview(portsMode, file)
  return {
    name,
    isOpen: name !== null,
    open: (service: string) => {
      const now = overrides.serviceOf(service)
      form.reset(serviceEditValues(now.row, now.web, now.file))
      setName(service)
    },
    close: () => setName(null),
    register: form.register,
    isOnWeb: form.watch('isOnWeb'),
    portsMode,
    /** What it opens on the server: as the file says, its own, or given; shown before a deploy. */
    portPreview,
    /** Where its ports come from and which they are, in a line. */
    portsLine: portsModeLine(portsMode, portPreview),
    portsDialog: useEditDialog(form, ['portsMode', 'portRows'], (values) => {
      const problem = values.portsMode === 'own' ? portPairsProblem(portRowsText(values.portRows)) : ''
      return problem ? { field: 'portRows', message: problem } : null
    }),
    /** The port its Compose file says it listens on; none when the file says none. */
    filePort: file.port,
    webPortMode,
    /** The port the router sends to and where it comes from, in a line. */
    webPortLine: webPortLine(webPortMode, webPort, file.port),
    /** Automatic leaves the port to each deploy's Compose file; set here starts from what the file says now. */
    setWebPortMode: (mode: WebPortMode) => {
      form.setValue('webPortMode', mode, { shouldDirty: true })
      form.setValue('port', mode === 'own' && file.port ? String(file.port) : '', { shouldDirty: true })
    },
    webPortDialog: useEditDialog(form, ['webPortMode', 'port'], (values) =>
      values.webPortMode === 'auto' || values.port.trim()
        ? null
        : { field: 'port', message: 'Say the port it listens on.' },
    ),
    webPortError: form.formState.errors.port?.message,
    /** How a variable names the port it opens on the server. */
    portReference: name ? serviceReference(name, 'port') : '',
    setPortsMode: (mode: ServiceEditValues['portsMode']) => form.setValue('portsMode', mode, { shouldDirty: true }),
    portRows: portRows.fields,
    addPort: () => portRows.append({ published: '', target: file.port ? String(file.port) : '' }),
    removePort: portRows.remove,
    portsError: form.formState.errors.portRows?.root?.message ?? form.formState.errors.portRows?.message,
    submit: form.handleSubmit((values) => {
      if (name === null) return
      overrides.applyService(name, values)
      setName(null)
    }),
  }
}

export type ServiceEditorModel = ReturnType<typeof useServiceEditor>
