---
name: chakra-ui-react
description: Blacksmith UI Kit (@blacksmith/ui-kit) — branded wrappers around Chakra UI v2. Always import UI from @ui-kit/* aliases; only fall back to @chakra-ui/react for layout primitives and a few hooks/components the kit doesn't expose.
---

## Blacksmith UI Kit — Component Library

> **CRITICAL RULE: Import UI components from `@ui-kit/atoms`, `@ui-kit/molecules`, `@ui-kit/organisms`, and `@ui-kit/layouts`. Do NOT import the same components directly from `@chakra-ui/react`.**
>
> The kit re-exports/wraps Chakra v2 with brand styling, semantic tokens, and project-specific variants (e.g. `Button` uses `primary | secondary | soft | subtle | danger`, not `colorScheme`). Importing directly from Chakra bypasses the design system and produces inconsistent UI.

### Import paths

| Tier | Import path | Contains |
|------|-------------|----------|
| Atoms | `@ui-kit/atoms` | Single-purpose components: buttons, inputs, text, badges, modals, etc. |
| Molecules | `@ui-kit/molecules` | Small composites: nav-item, pagination, search-input, callouts, etc. |
| Organisms | `@ui-kit/organisms` | Larger composites: nav-rail, page-header, section, sidebar |
| Layouts | `@ui-kit/layouts` | Page shells: app-shell |
| Theme | `@ui-kit/theme` | Chakra theme object (used by `ChakraProvider`) |
| Brand | `@ui-kit/brand` | Brand SVG assets and shared brand utilities |

### Atoms (`@ui-kit/atoms`)

| Import | Purpose / key props |
|--------|---------------------|
| `Alert` | Inline alert with `intent`: `info \| success \| warning \| danger` (NOT Chakra `status`) |
| `Avatar` | Avatar with `name` for fallback initials |
| `Badge` | Status pill with `intent`: `primary \| success \| warning \| danger \| neutral` (NOT Chakra `colorScheme`) |
| `Breadcrumb`, `BreadcrumbItem`, `BreadcrumbLink` | Breadcrumb trail |
| `Button` | `variant`: `primary \| secondary \| soft \| subtle \| danger`, `size`: `sm \| md \| lg` (NOT `colorScheme`) |
| `Card` | Branded card with optional `eyebrow`, `title`, `subtitle`, `meta`, `footer` props (auto-renders header/footer) |
| `CardHeader`, `CardBody`, `CardFooter` | When you need explicit sub-parts |
| `Checkbox`, `CheckboxField` | `Checkbox` is bare; `CheckboxField` adds label/help/error in a `Field` wrapper |
| `ColorModeToggle`, `DarkMode`, `LightMode` | Color-mode controls + lock components |
| `Container` | Max-width centered container |
| `DarkSurface` | Locks visual color mode to dark while preserving `toggleColorMode` |
| `Divider` | Horizontal/vertical separator |
| `Drawer`, `DrawerOverlay`, `DrawerContent`, `DrawerHeader`, `DrawerBody`, `DrawerFooter`, `DrawerCloseButton` | Slide-out panel |
| `Field` | Generic labelled-field wrapper (label + helper + error). Used by `*Field` atoms |
| `Flex`, `Spacer` | Re-exports of Chakra's flex primitives (kit-blessed) |
| `Form` | Form root (re-exports `<form>`-related Chakra utilities) |
| `Heading` | Semantic heading. Use `as` (h1–h6) and `size` |
| `Input`, `InputGroup`, `InputLeftAddon`, `InputRightAddon`, `InputLeftElement`, `InputRightElement` | Text input + addon/element slots |
| `Link` | Re-export of Chakra `Link`. Pair with `as={RouterLink}` for SPA routing |
| `List`, `ListItem`, `ListIcon`, `OrderedList`, `UnorderedList` | Lists |
| `LiveDot` | Animated "live" pulse indicator |
| `LogoMark` | Brand mark icon |
| `Menu`, `MenuButton`, `MenuList`, `MenuItem`, `MenuDivider`, `MenuGroup`, `MenuOptionGroup`, `MenuItemOption`, `MenuCommand` | Menu (kit's `MenuList` is wrapped in `Portal` automatically) |
| `Modal`, `ModalOverlay`, `ModalContent`, `ModalHeader`, `ModalBody`, `ModalFooter`, `ModalCloseButton`, `useDisclosure` | Modal + its disclosure hook |
| `NumberInput`, `NumberInputField`, `NumberInputStepper`, `NumberIncrementStepper`, `NumberDecrementStepper`, `NumberField` | Numeric inputs |
| `PinInput`, `PinInputField`, `PinField` | OTP / PIN entry |
| `Progress` | Progress bar |
| `Radio`, `RadioGroup`, `RadioField` | Radio inputs |
| `Select`, `SelectField` | Native select wrappers |
| `Skeleton`, `SkeletonText`, `SkeletonCircle` | Loading placeholders |
| `Slider`, `SliderTrack`, `SliderFilledTrack`, `SliderThumb`, `SliderField` | Range inputs |
| `Spinner` | Loading spinner |
| `Stat`, `StatLabel`, `StatNumber`, `StatHelpText`, `StatArrow`, `StatGroup` | Stat display |
| `Surface` | Branded surface treatment. `tone`: `paper \| subtle \| accent`, `size`: `xs \| sm \| md \| lg \| xl` |
| `Switch`, `SwitchField` | Toggle |
| `Table`, `TableContainer`, `TableCaption`, `Thead`, `Tbody`, `Tfoot`, `Tr`, `Th`, `Td` | Tables |
| `Tabs`, `TabList`, `Tab`, `TabPanels`, `TabPanel`, `TabIndicator` | Tabs |
| `Text` | `variant`: `body \| prose \| lede \| muted \| mono \| eyebrow` |
| `TextField`, `TextareaField` | Single-line / multi-line text in a `Field` wrapper |
| `Textarea` | Bare textarea |
| `Toast` (component), `useToast` | Programmatic + declarative toasts |
| `Tooltip` | Hover hint (`label` prop) |

### Molecules (`@ui-kit/molecules`)

| Import | Purpose |
|--------|---------|
| `BrandLockup` | Logo + wordmark with `size` and `subtitle` |
| `Callout` | Highlighted prose block |
| `ConfirmModal` | Pre-built confirm-action dialog |
| `DescriptionList` | Term/definition pairs |
| `EmptyState` | Empty-list placeholder with icon, title, action |
| `MetaRow` | Inline metadata row (key · value · key · value) |
| `NavItem` | Single nav row used inside `NavRail` / `Sidebar` |
| `Pagination` | Page controls |
| `SearchInput` | Search box with icon and clear button |
| `StatCard` | `Stat` rendered inside a `Card` |

### Organisms (`@ui-kit/organisms`)

| Import | Purpose |
|--------|---------|
| `NavRail` | Branded vertical app rail (sticky, dark, with brand + footer slots) |
| `PageHeader` | Page header with title, subtitle, actions |
| `Section` | Themed page section with optional title row |
| `Sidebar` | Light-mode side panel |

### Layouts (`@ui-kit/layouts`)

| Import | Purpose |
|--------|---------|
| `AppShell` | Page shell composing rail + content area (`rail`, `contentMaxW`, `contentPadding`) |

---

### When to import from `@chakra-ui/react`

The kit does NOT wrap layout primitives or every Chakra utility. Import these directly from `@chakra-ui/react`:

- **Layout primitives:** `Box`, `VStack`, `HStack`, `Stack`, `SimpleGrid`, `Grid`, `GridItem`, `Wrap`, `WrapItem`, `Center`, `Square`, `Circle`, `AspectRatio`
- **Hooks not exposed by kit:** `useColorMode`, `useColorModeValue`, `useBreakpointValue`, `useMediaQuery`, `useClipboard`, `useBoolean`, `useOutsideClick`, `useMergeRefs`, `useTheme`
  - (Note: `useDisclosure` and `useToast` ARE exposed by `@ui-kit/atoms` — use those.)
- **Components without a kit equivalent:** `IconButton`, `ButtonGroup`, `AlertDialog` (and sub-parts), `Popover` (and sub-parts), `Accordion` (and sub-parts), `Tag` (and sub-parts), `Image`, `Code`, `Kbd`

If you find yourself reaching into `@chakra-ui/react` for a component that exists in the kit, switch to the kit import — that's a bug.

### When raw HTML IS acceptable

- `<main>`, `<section>`, `<header>`, `<footer>`, `<nav>`, `<article>`, `<aside>` — semantic landmarks (use kit/Chakra layout primitives inside them)
- `<Link>` from `react-router-dom` — for SPA navigation. Pair with kit's `Link` or `Button` via `as={RouterLink}`
- Icons from `lucide-react`
- `<form>` element with React Hook Form (use kit form components inside)

---

### Key behavioral deltas vs raw Chakra

| Component | Chakra prop | Kit prop |
|-----------|-------------|----------|
| `Button` | `colorScheme="blue"`, `variant="solid"` | `variant="primary"` (and `secondary \| soft \| subtle \| danger`) |
| `Badge` | `colorScheme="green"`, `variant="..."` | `intent="success"` (and `primary \| warning \| danger \| neutral`) |
| `Alert` | `status="error"` | `intent="danger"` (and `info \| success \| warning`); kit `Alert` auto-renders icon + title + body |
| `Card` | Manual `CardHeader` / `CardBody` / `CardFooter` | Pass `eyebrow` / `title` / `subtitle` / `meta` / `footer` props; kit assembles the structure |
| `Text` | Style-prop driven | `variant` selects a tokenised style: `body \| prose \| lede \| muted \| mono \| eyebrow` |
| `Surface` | (no Chakra equivalent) | One-shot branded surface: `tone`, `size` |
| Modal `MenuList` | Manual `Portal` wrap | Kit `MenuList` is portaled by default |

### Spacing / radius / shadow tokens

The theme uses **named** token scales — prefer them over numeric Chakra defaults:

- Spacing: `none, xs, sm, md, lg, xl, xxl, xxxl, xxxxl` — used for `p`, `px`, `py`, `m`, `gap`, `spacing`, etc.
- Radii: `none, xs, sm, md, lg, xl, xxl, pill`
- Shadows: `none, xs, sm, md, lg, xl, edge, focus`
- Line heights: `none, tight, snug, normal, relaxed, loose`
- Letter spacing: `tighter, tight, snug, normal, none, wide, wider, widest`

Example: `<VStack spacing="lg" p="xl" borderRadius="md" boxShadow="sm">…</VStack>`

---

### Component-First Rules (updated)

1. **UI components** → import from `@ui-kit/atoms` / `@ui-kit/molecules` / `@ui-kit/organisms` / `@ui-kit/layouts`. NEVER import the same component from `@chakra-ui/react`.
2. **Layout primitives** (`Box`, `VStack`, `HStack`, `SimpleGrid`, etc.) → `@chakra-ui/react`. NEVER use `<div className="flex …">` or `<div className="grid …">`.
3. **Typography** → `Heading` and `Text` from `@ui-kit/atoms`. NEVER raw `<h1>`–`<h6>` or `<p>` or `<span>` with text classes.
4. **Buttons** → `Button` from `@ui-kit/atoms` with `variant` prop. NEVER `<button>` or styled `<a>`.
5. **Form fields** → kit's `TextField`, `TextareaField`, `CheckboxField`, `RadioField`, `SelectField`, `SwitchField`, `NumberField`, `PinField`, `SliderField` — they handle label + helper + error in one component. Use bare `Input`/`Textarea`/etc. only when you specifically need to opt out of the `Field` wrapper.
6. **Cards** → `Card` from `@ui-kit/atoms` (use the high-level props before reaching for `CardHeader`/`CardBody`/`CardFooter`).
7. **Surfaces** → `Surface` from `@ui-kit/atoms` for any branded panel — don't hand-roll `bg + border + radius + shadow + p` on a `Box`.
8. **Modals/drawers/tooltips/menus** → kit equivalents.
9. **Tables** → `Table` + `Thead`/`Tbody`/`Tr`/`Th`/`Td` from `@ui-kit/atoms`.
10. **Loading** → `Skeleton` / `Spinner` from `@ui-kit/atoms`. NEVER hand-rolled pulse divs.
11. **Inline alerts** → `Alert` from `@ui-kit/atoms` with `intent`. NEVER plain styled error text.
12. **Toasts** → `useToast` from `@ui-kit/atoms`.
13. **App shell / nav rail / page header / sections / sidebars** → `@ui-kit/layouts` and `@ui-kit/organisms`.

### Theme

- `ChakraProvider` wraps the app with the kit's theme: `import { theme } from '@blacksmith/ui-kit/theme'`.
- Color mode: `useColorMode()` from `@chakra-ui/react`, `<ColorModeScript>` in the entry, and `<ColorModeToggle>` from `@ui-kit/atoms`.

---

### Example: HowItWorks section

```tsx
import { Box, SimpleGrid, VStack } from '@chakra-ui/react'
import { Container, Heading, Surface, Text } from '@ui-kit/atoms'
import { howItWorksSteps } from '../data'

export function HowItWorks() {
  return (
    <Box as="section" py="xxxl">
      <Container maxW="container.xl">
        <VStack spacing="sm" align="center" mb="xl">
          <Heading as="h2" size="xl">How It Works</Heading>
          <Text variant="muted">Book your stay in three simple steps</Text>
        </VStack>

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing="lg" maxW="4xl" mx="auto">
          {howItWorksSteps.map((item) => (
            <Surface key={item.step} tone="paper" size="md">
              <VStack spacing="sm" align="center">
                <item.icon size={28} />
                <Text fontWeight={600}>{item.title}</Text>
                <Text variant="muted" textAlign="center">{item.description}</Text>
              </VStack>
            </Surface>
          ))}
        </SimpleGrid>
      </Container>
    </Box>
  )
}
```

### Example: Resource list page

```tsx
import { useRef, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box, HStack, VStack } from '@chakra-ui/react'
import {
  Badge,
  Button,
  Card,
  Heading,
  IconButton,
  Menu, MenuButton, MenuList, MenuItem, MenuDivider,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, ModalCloseButton,
  Skeleton,
  Table, TableContainer, Thead, Tbody, Tr, Th, Td,
  useDisclosure,
} from '@ui-kit/atoms'
import { Edit, MoreHorizontal, Plus, Trash2 } from 'lucide-react'

function ResourceListPage({ resources, isLoading, onDelete }) {
  const { isOpen, onOpen, onClose } = useDisclosure()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  if (isLoading) {
    return (
      <Card>
        <VStack spacing="md">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} h="48px" w="full" />
          ))}
        </VStack>
      </Card>
    )
  }

  return (
    <Card
      title={<Heading size="md">Resources</Heading>}
      meta={
        <Button as={RouterLink} to="/resources/new" variant="primary" leftIcon={<Plus size={16} />}>
          Create
        </Button>
      }
    >
      <TableContainer>
        <Table>
          <Thead>
            <Tr>
              <Th>Title</Th>
              <Th>Status</Th>
              <Th w="48px" />
            </Tr>
          </Thead>
          <Tbody>
            {resources.map((r) => (
              <Tr key={r.id}>
                <Td>{r.title}</Td>
                <Td><Badge intent="success">{r.status}</Badge></Td>
                <Td>
                  <Menu>
                    <MenuButton as={IconButton} icon={<MoreHorizontal size={16} />} variant="ghost" size="sm" />
                    <MenuList>
                      <MenuItem as={RouterLink} to={`/resources/${r.id}/edit`} icon={<Edit size={16} />}>
                        Edit
                      </MenuItem>
                      <MenuDivider />
                      <MenuItem
                        icon={<Trash2 size={16} />}
                        color="red.500"
                        onClick={() => { setDeleteId(r.id); onOpen() }}
                      >
                        Delete
                      </MenuItem>
                    </MenuList>
                  </Menu>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>

      <Modal isOpen={isOpen} onClose={onClose} initialFocusRef={cancelRef}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Delete Resource</ModalHeader>
          <ModalCloseButton />
          <ModalBody>Are you sure? This cannot be undone.</ModalBody>
          <ModalFooter>
            <HStack spacing="sm">
              <Button ref={cancelRef} variant="subtle" onClick={onClose}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => { if (deleteId) onDelete(deleteId); onClose() }}
              >
                Delete
              </Button>
            </HStack>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Card>
  )
}
```
