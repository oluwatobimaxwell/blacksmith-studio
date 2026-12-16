import type { AuthEnum, ConnectorWriteRequest } from '@blacksmith/api'

export interface ConnectorFormValues {
  name: string
  url: string
  auth: AuthEnum
  headerName: string
  credential: string
}

export const EMPTY_CONNECTOR_FORM: ConnectorFormValues = {
  name: '',
  url: '',
  auth: 'none',
  headerName: 'Authorization',
  credential: '',
}

/** What the form sends: a shared credential's header and value only when it signs in with one. */
export function connectorRequest(values: ConnectorFormValues): ConnectorWriteRequest {
  return {
    name: values.name.trim(),
    url: values.url.trim(),
    auth: values.auth,
    ...(values.auth === 'header' ? { header_name: values.headerName.trim(), credential: values.credential } : {}),
  }
}

/** Whether the form has what adding a connector needs. One its members sign in to needs only its name and address:
 *  the admin signs in next. */
export function isConnectorFormReady(values: ConnectorFormValues): boolean {
  const signsIn = values.auth !== 'header' || Boolean(values.headerName.trim() && values.credential.trim())
  return Boolean(values.name.trim() && values.url.trim()) && signsIn
}
