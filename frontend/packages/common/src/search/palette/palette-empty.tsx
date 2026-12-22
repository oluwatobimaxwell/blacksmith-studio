import { Text } from '@blacksmith/ui-kit'

interface PaletteEmptyProps {
  /** The project searched, when there is one. */
  where?: string
}

export function PaletteEmpty({ where }: PaletteEmptyProps) {
  return (
    <Text fontSize="13px" color="ink.muted" textAlign="center" py="xl" px="lg">
      Nothing found in {where ?? 'this project'}.
    </Text>
  )
}
