import { IconButton, useColorMode, type IconButtonProps } from '@chakra-ui/react'
import { Moon, Sun } from 'lucide-react'

export { DarkMode, LightMode } from '@chakra-ui/react'

export interface ColorModeToggleProps extends Omit<IconButtonProps, 'aria-label' | 'icon' | 'onClick'> {
  size?: 'sm' | 'md' | 'lg'
  /** Called with the mode to switch to, in place of switching it here: for an app that keeps the choice itself. */
  onModeChange?: (next: 'light' | 'dark') => void
}

export function ColorModeToggle({ size = 'sm', variant = 'subtle', onModeChange, ...rest }: ColorModeToggleProps) {
  const { colorMode, toggleColorMode } = useColorMode()
  const isDark = colorMode === 'dark'

  return (
    <IconButton
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      icon={isDark ? <Sun size={14} strokeWidth={2} /> : <Moon size={14} strokeWidth={2} />}
      onClick={onModeChange ? () => onModeChange(isDark ? 'light' : 'dark') : toggleColorMode}
      variant={variant}
      size={size}
      {...rest}
    />
  )
}
