import { useState } from 'react'
import { TextareaField } from '@blacksmith/ui-kit'
import { parseFirebaseConfig } from '../utils'

/** A box to paste the firebaseConfig into, which fills in the web app's fields. */
export function FirebaseConfigPaste({ onFill }: { onFill: (values: Record<string, string>) => void }) {
  const [found, setFound] = useState<number | null>(null)
  return (
    <TextareaField
      label="Paste the firebaseConfig"
      helper={
        found === null
          ? 'Copy it from the Firebase console and the fields below fill themselves in. Or type them in.'
          : found
            ? `Filled in ${found} of 4 fields.`
            : 'No config found in that. Copy the whole firebaseConfig block.'
      }
      rows={4}
      fontFamily="mono"
      placeholder={'const firebaseConfig = {\n  apiKey: "...",\n  ...\n}'}
      onChange={(event) => {
        const values = parseFirebaseConfig(event.target.value)
        setFound(event.target.value.trim() ? Object.keys(values).length : null)
        onFill(values)
      }}
    />
  )
}
