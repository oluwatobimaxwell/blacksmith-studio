import { useEffect, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useColorMode } from '@chakra-ui/react'
import { Flex, Page, Surface, Text } from '@blacksmith/ui-kit'
import { BRAND_NAME } from '@/shared/brand'

const TITLE = 'Appearance'
const DESCRIPTION = `How ${BRAND_NAME} looks on this device. The choice is saved here, not on your account.`

type ThemePreference = 'light' | 'dark' | 'system'

const THEME_KEY = 'theme-preference'

interface ThemeChoice {
  value: ThemePreference
  label: string
  description: string
  icon: LucideIcon
}

const CHOICES: ThemeChoice[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Always use the light theme.',
    icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Always use the dark theme.',
    icon: Moon,
  },
  {
    value: 'system',
    label: 'System',
    description: 'Match what your operating system is using.',
    icon: Monitor,
  },
]

export default function AppearanceSection() {
  const { colorMode, setColorMode } = useColorMode()
  const [preference, setPreference] = useState<ThemePreference>(() => readPreference())

  // Keep the OS-matched mode in sync with system changes while
  // 'system' is the chosen preference.
  useEffect(() => {
    if (preference !== 'system') return
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => setColorMode(mql.matches ? 'dark' : 'light')
    apply()
    mql.addEventListener('change', apply)
    return () => mql.removeEventListener('change', apply)
  }, [preference, setColorMode])

  const choose = (next: ThemePreference) => {
    setPreference(next)
    localStorage.setItem(THEME_KEY, next)
    if (next === 'light' || next === 'dark') setColorMode(next)
    else {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      setColorMode(isDark ? 'dark' : 'light')
    }
  }

  return (
    <Page title={TITLE} description={DESCRIPTION}>
      <Flex direction="column" gap="md">
        <Flex gap="md" wrap="wrap">
          {CHOICES.map((choice) => (
            <ThemeOption
              key={choice.value}
              choice={choice}
              isSelected={preference === choice.value}
              onSelect={() => choose(choice.value)}
            />
          ))}
        </Flex>
        <Text fontSize="12px" color="ink.faint">
          Currently rendering in {colorMode} mode.
        </Text>
      </Flex>
    </Page>
  )
}

function ThemeOption({
  choice,
  isSelected,
  onSelect,
}: {
  choice: ThemeChoice
  isSelected: boolean
  onSelect: () => void
}) {
  const { icon: Icon } = choice
  return (
    <Surface
      as="button"
      type="button"
      display="flex"
      flexDirection="column"
      alignItems="flex-start"
      gap="sm"
      flex="1 1 200px"
      minW="200px"
      p="md"
      borderRadius="md"
      borderColor={isSelected ? 'accent' : undefined}
      cursor="pointer"
      textAlign="left"
      position="relative"
      transition="border-color 0.15s ease, background 0.15s ease"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
      onClick={onSelect}
      aria-pressed={isSelected}
    >
      <Flex align="center" justify="space-between" w="full">
        <Flex align="center" justify="center" boxSize="32px" borderRadius="md" bg="surface.subtle" color="ink">
          <Icon size={16} aria-hidden />
        </Flex>
        {isSelected && (
          <Flex align="center" justify="center" boxSize="18px" borderRadius="full" bg="accent" color="surface.paper">
            <Check size={11} strokeWidth={3} aria-hidden />
          </Flex>
        )}
      </Flex>
      <Flex direction="column" gap="xs">
        <Text fontSize="14px" color="ink" fontWeight={500}>
          {choice.label}
        </Text>
        <Text fontSize="12.5px" color="ink.muted">
          {choice.description}
        </Text>
      </Flex>
    </Surface>
  )
}

function readPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system'
  const stored = localStorage.getItem(THEME_KEY)
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored
  }
  return 'system'
}
