# Studio's UI kit for apps

All of Studio's UI kit for an app's screens: its atoms, molecules, organisms (page headers, sections, settings, charts,
conversations, comment threads and the rest), layouts (split screens, pages, panels) and hooks, with Chakra's layout
primitives (`Box`, `VStack`, `HStack`, `SimpleGrid` and the rest). The heavy ones have entries of their own, so an app
carries them only in the page that uses them: the editors (Monaco, BlockNote) from `@blacksmith/apps-ui/editors`, the
file viewers from `@blacksmith/apps-ui/files`.

**`COMPONENTS.md` lists every one**, by entry and part of the kit, with what it is for. Use the kit's before writing a
component of your own.

`AppsUiProvider` gives them the kit's theme and typefaces, light or dark as Studio is. `renderApp` from
`@blacksmith/apps-react` puts it around the app already, so most apps never use it directly.

```tsx
import { Badge, Button, Heading, Text, VStack } from '@blacksmith/apps-ui'
```

```tsx
import { BarChart, PageHeader, SplitScreen } from '@blacksmith/apps-ui'
import { SourceEditor } from '@blacksmith/apps-ui/editors'
import { FileViewer } from '@blacksmith/apps-ui/files'
```

`yarn catalogue` writes `COMPONENTS.md` again from the kit's source, after the kit changes.
