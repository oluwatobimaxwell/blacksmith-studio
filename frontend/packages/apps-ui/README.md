# Studio's UI kit for apps

The components of Studio's UI kit for an app's screens: its atoms, its molecules but the editors and file viewers
(which carry Monaco, BlockNote and the office renderers), and Chakra's layout primitives (`Box`, `VStack`, `HStack`,
`SimpleGrid` and the rest).

`AppsUiProvider` gives them the kit's theme and typefaces, light or dark as Studio is. `renderApp` from
`@blacksmith/apps-react` puts it around the app already, so most apps never use it directly.

```tsx
import { Badge, Button, Heading, Text, VStack } from '@blacksmith/apps-ui'
```
