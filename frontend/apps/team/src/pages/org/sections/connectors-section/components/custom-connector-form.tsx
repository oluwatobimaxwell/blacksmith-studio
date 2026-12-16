import { VStack } from '@chakra-ui/react'
import { Alert, SelectField, Text, TextField } from '@blacksmith/ui-kit'
import type { AddConnectorForm } from '../hooks'
import { AUTH_LABEL } from '../utils'

/** A server of your own: its name, address and how it signs in. */
export function CustomConnectorForm({ form }: { form: AddConnectorForm }) {
  return (
    <VStack align="stretch" spacing="md">
      {form.error && <Alert intent="danger">{form.error}</Alert>}
      <TextField
        label="Name"
        placeholder="Our internal API"
        value={form.values.name}
        onChange={(event) => form.set('name', event.target.value)}
      />
      <TextField
        label="Server address"
        placeholder="https://mcp.example.com/mcp"
        value={form.values.url}
        onChange={(event) => form.set('url', event.target.value)}
      />
      <SelectField label="Sign-in" value={form.values.auth} onChange={(event) => form.set('auth', event.target.value)}>
        <option value="none">{AUTH_LABEL.none}</option>
        <option value="header">{AUTH_LABEL.header}</option>
        <option value="oauth">{AUTH_LABEL.oauth}</option>
      </SelectField>
      {form.values.auth === 'oauth' && (
        <Text fontSize="12.5px" color="ink.muted">
          Each member signs in with their own account on the service. You sign in first, which adds it.
        </Text>
      )}
      {form.values.auth === 'header' && (
        <>
          <TextField
            label="Header"
            helper="Sent with every call. Everyone's agents use this one credential."
            value={form.values.headerName}
            onChange={(event) => form.set('headerName', event.target.value)}
          />
          <TextField
            label="Credential"
            type="password"
            placeholder="Bearer …"
            helper="The whole header value. Kept encrypted and never shown again."
            value={form.values.credential}
            onChange={(event) => form.set('credential', event.target.value)}
          />
        </>
      )}
    </VStack>
  )
}
