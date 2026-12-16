import { useTheme, type SystemStyleObject } from '@chakra-ui/react'

type StyleKind = 'layerStyles' | 'textStyles'

function useThemeStyle(kind: StyleKind, name: string): SystemStyleObject {
  const theme = useTheme()
  return (theme[kind]?.[name] as SystemStyleObject | undefined) ?? {}
}

/**
 * A theme layer style as an `sx` object. The `layerStyle` prop gives
 * way to every key a component's own theme styles already set, so on
 * a themed component (`Avatar`, `Divider`, `PopoverContent`) half of
 * it is silently dropped. `sx` wins over those. On a plain `Box` or
 * `Flex` the prop is enough.
 */
export function useLayerStyle(name: string): SystemStyleObject {
  return useThemeStyle('layerStyles', name)
}

/** A theme text style as an `sx` object, for the kit `Text`, whose
 *  variant would otherwise win over the `textStyle` prop. */
export function useTextStyle(name: string): SystemStyleObject {
  return useThemeStyle('textStyles', name)
}
