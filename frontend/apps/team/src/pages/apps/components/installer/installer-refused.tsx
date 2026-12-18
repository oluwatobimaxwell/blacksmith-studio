import { Alert } from '@blacksmith/ui-kit'

interface Props {
  refusal: string
}

/** Why the bundle can't be added, in the words the server gave. */
export function InstallerRefused({ refusal }: Props) {
  return (
    <Alert intent="danger" title="Fix this and choose the bundle again">
      {refusal}
    </Alert>
  )
}
