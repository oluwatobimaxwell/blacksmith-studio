import { SearchInput } from '@blacksmith/ui-kit'

interface Props {
  query: string
  onChange: (query: string) => void
  placeholder: string
}

/** Narrows the sidebar's chats to those holding what is typed. */
export function ChatsSearch({ query, onChange, placeholder }: Props) {
  return (
    <SearchInput
      size="sm"
      placeholder={placeholder}
      value={query}
      onChange={(event) => onChange(event.target.value)}
      onClear={() => onChange('')}
    />
  )
}
