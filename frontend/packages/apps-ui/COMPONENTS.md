# The UI kit an app gets

Written by `yarn catalogue` from the kit's source: do not edit it by hand. Each line is a component or hook and
the first sentence of its doc comment; its props and the rest are in `@blacksmith/ui-kit/src`, beside it.

Chakra's layout primitives come from `@blacksmith/apps-ui` too: `AspectRatio`, `Box`, `Center`, `Grid`, `GridItem`, `HStack`, `SimpleGrid`, `Stack`, `VStack`, `Wrap`.

## `@blacksmith/apps-ui`

Everything but the editors and file viewers. An app carries only what it imports.

### Atoms

- `ActionMenu`
- `Alert`
- `AmountField`: A money amount, grouped for reading once it is left and plain while it is typed, with its currency's symbol before it.
- `Avatar`: A face, or initials without one.
- `AvatarBadge`
- `AvatarGroup`
- `Badge`
- `BlueprintBackdrop`: A faint blueprint grid, flat, with no glow or light across it, filling its positioned parent.
- `Breadcrumb`
- `Button`: Polymorphic via Chakra's `forwardRef` rather than React's: that is what carries the `as` target's own props through the type, so `<Button as={Link} to="/settings">` is accepted and `to` is checked against the router's `Link`.
- `ButtonGroup`: Buttons side by side.
- `Card`
- `Checkbox`
- `CheckboxField`
- `CheckboxGroup`
- `CircularProgress`
- `CircularProgressLabel`
- `ColorModeToggle`
- `Container`
- `DarkMode`
- `DarkSurface`
- `Divider`
- `Drawer`
- `DrawerBody`
- `DrawerCloseButton`
- `DrawerContent`
- `DrawerFooter`
- `DrawerHeader`
- `DrawerOverlay`
- `Field`
- `Flex`
- `FormControl`
- `FormErrorMessage`
- `FormHelperText`
- `FormLabel`
- `Heading`
- `IconButton`: Square by construction, at every size.
- `Input`
- `InputGroup`
- `InputLeftAddon`
- `InputLeftElement`
- `InputRightAddon`
- `InputRightElement`
- `LightMode`
- `Link`
- `List`
- `ListIcon`
- `ListItem`
- `LiveDot`
- `Menu`
- `MenuButton`
- `MenuCommand`
- `MenuDivider`
- `MenuGroup`
- `MenuItem`
- `MenuItemOption`
- `MenuList`
- `MenuOptionGroup`
- `Modal`: Chakra's, entering with a short fade and rise under forge (none under reduced motion).
- `ModalBody`
- `ModalCloseButton`
- `ModalContent`
- `ModalFooter`
- `ModalHeader`
- `ModalOverlay`
- `NotificationBadge`: The cross-app "you have something" badge.
- `NumberDecrementStepper`
- `NumberField`
- `NumberIncrementStepper`
- `NumberInput`
- `NumberInputField`
- `NumberInputStepper`
- `OrbitLoader`: Work under way: four small cubes in a square, lit one after another round it, each fading as the light moves on.
- `OrderedList`
- `PasswordField`: A `TextField` configured for passwords with a built-in show/hide toggle.
- `Pill`: Compact chip — interactive toggle (`isActive`) or static tonal tag (`intent`).
- `PinField`
- `PinInput`
- `PinInputField`
- `Popover`
- `PopoverAnchor`
- `PopoverArrow`
- `PopoverBody`
- `PopoverContent`: Chakra's, with the forge entrance under forge.
- `PopoverHeader`
- `PopoverTrigger`
- `Portal`
- `Progress`
- `ProgressRing`: Progress as a ring, filled in the brand green over a quiet track.
- `Radio`
- `RadioField`
- `RadioGroup`
- `RangeSlider`
- `RangeSliderFilledTrack`
- `RangeSliderThumb`
- `RangeSliderTrack`
- `ScaledSandboxFrame`: A `SandboxFrame` laid out at its design width and shrunk by a CSS transform rather than by narrowing the iframe itself.
- `Select`
- `Skeleton`
- `SkeletonCircle`
- `SkeletonText`
- `Slider`
- `SliderField`
- `SliderFilledTrack`
- `SliderMark`
- `SliderThumb`
- `SliderTrack`
- `Spacer`
- `Spinner`
- `Stat`
- `StatArrow`
- `StatGroup`
- `StatHelpText`
- `StatLabel`
- `StatNumber`
- `StudioMark`: Blacksmith Studio's logo: the agent's prompt on its green tile.
- `Surface`: Brand-correct surface treatment in one component.
- `Switch`
- `SwitchField`
- `Tab`
- `TabIndicator`
- `Table`
- `TableCaption`
- `TableContainer`
- `TabList`
- `TabPanel`
- `TabPanels`
- `Tabs`
- `Tbody`
- `Td`
- `Text`
- `Textarea`
- `TextareaField`
- `TextField`
- `Tfoot`
- `Th`
- `Thead`
- `Tooltip`
- `Tr`
- `UnorderedList`
- `UntrustedHtmlFrame`: A complete HTML document shown the way every untrusted document in the product is: `allow-scripts` with no `allow-same-origin`, which forces an opaque origin even in this tab, so the document cannot reach the session, storage or the DOM around it.
- `useCanvasEscape`: Runs `onEscape` when the reader presses Escape inside the canvas.
- `useCanvasHeight`: The height a canvas reports for itself, once it has one.
- `useCanvasSnapshot`: Asks a canvas for a picture of itself and waits for it.
- `useDisclosure`
- `useFrameChannel`: The same validated channel, for messages that are not told apart by a `type`, such as the JSON-RPC an app's screen speaks, and for frames with an origin of their own, whose messages must come from it.
- `useFrameMessage`: The inbound half of the sandbox boundary: one validated channel from one frame.
- `useToast`
- `WidthToggle`: Widens what it sits on to the whole screen, and back.

### Molecules

- `Accordion`
- `AccordionPanelItem`
- `AccordionRow`: One item of an `Accordion` as a plain row: hairlined from the next, no card, a chevron that turns as it opens.
- `AccountCard`: Avatar + identity card.
- `ActionDock`: A floating bar of actions, centred over the page it belongs to: a softly rounded box, as a toolbar is.
- `ActionDockChoice`: A floating-bar choice: the current one's icon with a chevron, opening every choice as a row, or a grid, of icons.
- `ActionDockDivider`: The hairline between two groups of dock actions.
- `ActionDockToggle`: A floating-bar button that stays pressed while what it chooses holds: a tool, picking or commenting.
- `ActionDockTrigger`: A floating-bar button that opens a menu: its icon and a small chevron, as one quiet square.
- `AgentWorkingFrame`: An agent at work on what it covers: an edge round it in the agent's colour, and a pill at its top with the agent's mark ringed as it works, its dots going, "Following" it or that it waits to start, and a way to stop, asking first when it should.
- `AvatarStack`: A row of overlapping avatars with optional per-tile tooltips and an optional trailing label.
- `Banner`: Inline notice with optional icon + action button.
- `BannerStack`: A slot of top-of-page banners that never piles them up.
- `BrandLockup`
- `BrandMark`: The logo of whichever product this app is.
- `BrandName`: The app's full product name as text, for copy that sits inside a sentence or heading: "Blacksmith Studio", or a product built on it.
- `BrandProvider`
- `Calendar`
- `CalendarHeatmap`: A year of days as a grid of weeks, darker the more each day holds, with month names along the top and a legend below.
- `Callout`
- `CanvasCard`: How an agent-authored view sits in the conversation before anyone opens it.
- `CanvasFailed`: The place where a view was going to be, and isn't.
- `CanvasPreview`: A canvas running live in the message bubble.
- `ChatCard`: Something an agent put in a chat beside its words: a step, a question, a proposal.
- `ChatCardAction`: An action at a chat card's foot: a small pill, quiet by default, `variant="primary"` for the one that goes ahead.
- `ChatCardNotice`: Above a chat card that needs the reader, or did: a soft pill with a dot, "Needs your input".
- `ChatCardRow`: A row of a chat card: flush to its edges, a hairline above it.
- `ChatCardStatus`: How a chat card stands, at its header's end: a dot and a few words, in sentence case.
- `ChatIcon`: A chat card's or line's icon, at its size.
- `ChatStep`: A step an agent took, in a chat: one quiet line beside its words, not a card.
- `ChatStepAction`: An action at a chat step's end: a small quiet word that shows on hover.
- `ChatStepIcon`: The slot at the start of a chat line: its icon, or a loader while it works.
- `CoachMark`: A card pinned to something on the page, with the page still live underneath it.
- `CodeViewer`
- `CodeViewerHeader`: The bar over a file: its name at the left, its controls at the right.
- `ComingSoon`: Placeholder shown on routes that exist in the nav but haven't been built yet.
- `CommandHighlight`: A field's text drawn over it, its leading command highlighted and telling what it does on hover.
- `CommandInput`: A one-line input that highlights the command its text starts with, telling what it does on hover.
- `Confetti`: A single celebratory drop, fired once when this mounts.
- `ConfirmModal`
- `CopyButton`: Copies `value`, and says so for a moment.
- `DataList`: Shared shell for resource-list pages — skeleton loader, empty state, optional dimming for archived / history views, and an optional "Load more" footer.
- `DataTable`: Header-and-data table with built-in loading, empty, and pagination states.
- `DateField`: A date picked from the kit's calendar: the field reads like the kit's other inputs, "24 Oct 2026" with a calendar mark, and opens the calendar under it.
- `DatePicker`: Borderless calendar in a popover.
- `DescriptionList`
- `Dialog`: High-level modal wrapper for arbitrary content — forms, pickers, detail panels, anything that isn't a yes/no confirm.
- `DistributionBars`: A run of labelled bars — a distribution, read down rather than across.
- `DrawerPanel`: The composed side drawer every "open in a panel" surface should reach for.
- `DropOverlay`: Laid over an element while something is dragged onto it.
- `EmptyState`
- `EmptyStateIcon`: The picture on an empty state: one icon, large, on a soft round tile.
- `ErrorDetails`: An error, shown to whoever has to fix it: its words in a quiet code box with a way to copy them, and where it was thrown a click away.
- `FeatureCard`: Comparison/feature card.
- `FileDropPanel`: A dashed panel to drop files on, or to choose them with its button.
- `FileDropZone`: An area files can be dropped onto, wherever they land inside it.
- `FilePickButton`: A button that opens the file picker and hands over what was picked.
- `FilterChip`: Linear-style filter chip — a pill button that reads as either a suggestion ("+ Developer") when no value is set, or as a value-bearing pill ("Developer: Alice ✕") once the user picks one.
- `FloatingBar`: A bar that floats at the foot of a page's column while there is something to act on: a line saying what, and the buttons that do it.
- `GutterPlus`: The plus at the left of a pickable line's gutter, as on GitHub: shown as the pointer passes over the line (its row is a `group`), and pressed to start picking lines from there.
- `LabelChip`: Inline label with optional leading/trailing visuals and a quiet hover tint.
- `ListRow`: The single card used by every list page — sprints, channels, meetings, docs, anywhere else we line up records as clickable rows.
- `Markdown`: Renders Markdown using kit primitives.
- `MentionField`: A field that inserts things into its text: typing a trigger opens a list over it, in a portal above everything, with a search holding what followed the trigger; the one picked is written in where the trigger began.
- `MenuIdentityHeader`: Header of the account-menu popup — avatar + name + email + an optional label/CTA pill.
- `MetaRow`: A row of facts separated by dots, wrapping when it runs out of room.
- `MetricChart`: One measure over time as a thin line on a soft area, gaps where nothing was measured, on a quiet three-line grid.
- `ModalShell`: The shared chrome behind every "big modal" in the app — a wide, centered dialog with a fixed height, clipped corners, and a pinned close button.
- `ModalShellControls`: A big modal's full-screen and close buttons, side by side, wherever the modal sets them.
- `NavItem`
- `OptionCard`
- `OrDivider`: A horizontal rule with a centered label — typical "─── or ───" form-section separator.
- `PageCard`: One thing on a page of cards, as Claude's Projects page lays them out two to a row: its mark and name, what it is for and a grey foot, the whole card opening it.
- `PageDots`: Where you are in a short run of pages: a dot each, the current one drawn long.
- `Pagination`: A line of numbers, not a row of buttons: only the page you are on is filled in, and the arrows stay out of the way until wanted.
- `PanelRow`: One row of a `StackedPanel`.
- `PanelRowLabel`: The small caps label at the top of a panel row.
- `PanelTabs`: Flat-array tabs.
- `PhoneField`: A phone number from anywhere: the country as a flag and dialling code, then the number written the way that country writes it.
- `PickHeader`: Above a box opened under picked lines: what it is about, where the lines are from, and the way out.
- `PictureCard`: One thing in a row of cards, as Claude lists its recent artifacts under the chat box: a picture on top, then the title and a grey word on one line.
- `PillGroup`: Selectable row of pills — one is active at a time.
- `PillMultiGroup`: Row of pills where any number can be on at once — each tap toggles one.
- `PortEditor`: Ports in one line, as a field with an optional label and helper, edited in a dialog: where they come from, picked from a list, with the picked one's ports opened under it.
- `ProfileModal`: One person, up close: a portrait straddling a dark band, their name and role, then what they have to say, and a footer for what to do next.
- `Prose`: Markdown set as a document rather than as a message.
- `QuantityStepper`: A count stepped with − and + either side of a field it can also be typed into.
- `RadioRow`: One choice of a radio group as a row: its icon, title and what it is, a radio mark, and, once picked, what it shows opened under it.
- `RecordFrame`: The card a list of records sits in: one outline, one radius, and hairlines between whatever is put inside it.
- `RecordList`: A run of records as one object: a framed list of hairline-separated rows, long lists broken up by numbered pages, a button, or scrolling.
- `RecordPanel`: A block of a dashboard: a heading with its own count, an optional way through to the full surface, and a framed body.
- `RecordRow`: One line in a `RecordList`.
- `RowItem`: A compact "title over subtitle" list row with a slot pinned to the far right end.
- `SearchInput`
- `SegmentedControl`: Single-row, single-value picker — like Chakra `Tabs` but without panels, and with declarative `options` instead of `<Tab>` children.
- `SelectField`: A choice from a list, picked from the kit's Switcher: the same popover as the phone field's country picker, searchable when the list is long.
- `SideTabs`: A page's own sections as a list down its left side, the open one on a soft fill, and what it shows beside them, as Claude's settings are laid out.
- `SplitModal`: The composed two-pane modal every "sidebar + detail" surface should reach for — a wide, centered dialog split into a full-height left rail and an independently scrolling content region.
- `StackedPanel`: A panel of stacked rows, hairlined rather than boxed.
- `StatCard`
- `StepButton`: The round arrow that steps to the next thing in a sequence.
- `StepIndicator`
- `Switcher`: Vercel-style scope switcher: a clickable trigger showing the current scope, opening a popover with a search input, a list of pickable items, and an optional "create" affordance at the foot.
- `SwitcherTrigger`: Companion pill trigger for {@link Switcher}.
- `Toolbar`: Slim horizontal bar with `start` (left) and `end` (right) slots.
- `UnderlineTabs`: Tabs as a row of labels, the chosen one underlined on the rule beneath them.
- `useBrand`
- `useClientPaging`: Windowing for a list that already holds every row.
- `useDragTarget`
- `useFileDrop`
- `UserChip`
- `VersionChip`: "v2", for a view that replaced an earlier one.
- `VirtualList`: Virtualised list with optional infinite-scroll edge callbacks.
- `WorkingAvatar`: A teammate's face, ringed while they are mid-task.
- `ZoomControls`: Zoom, over the canvas rather than up in the chrome.

### Organisms

- `AccountMenu`: Account menu organism shared between every Blacksmith app.
- `AttachmentCard`
- `AttachmentRow`
- `AttachmentTile`
- `AttachmentViewerBody`
- `AttachmentViewerModal`
- `BarChart`
- `CanvasModal`: Where an agent-authored view actually runs, at full size.
- `CanvasSource`: The document, as text.
- `CommentCard`: The card every thread and draft sits on in the margin: it eases in, and the active one steps forward.
- `CommentInput`: A comment being written, growing with what is typed, and its send button: Enter sends it, Shift+Enter starts a new line, Escape (where given) puts it away.
- `CommentMargin`: The cards beside an artifact, each level with what it is about and none over another.
- `CommentsPanel`: Every comment on the artifact, open or resolved, as a list: each the words it is about, then what was said.
- `CommentThreadCard`: A thread in the margin, beside the words it is about, on its card.
- `Composer`
- `Conversation`
- `LineChart`
- `LoadingSkeleton`: Stand-in skeletons that match the cadence of a real thread — avatar bubble + meta strip + a few body lines per row.
- `LoadOlderButton`: Pill button shown above the messages list when older history is available.
- `MentionChip`
- `MessageBubble`
- `NavRail`: Vertical app navigation.
- `PageHeader`
- `PageSkeleton`: A page's placeholder, inside a frame that is already there.
- `PieChart`
- `QuoteBlock`: Words a message is about, above it: what they are, then the words with a marker beside them, folded when long.
- `ReferenceStrip`: What in the app a message is about, as cards above its words.
- `Section`
- `SettingsCard`: One topic of a settings page, boxed: a heading, what it controls, and a footer strip for its actions.
- `SettingsModal`: The composed settings modal every "sidebar + section" surface should reach for.
- `SettingsRail`: Generic settings-rail: search input + two grouped sections.
- `SettingsRailGroup`
- `SettingsRailItem`
- `SettingsSaveBar`: Sticky save bar — appears only when the form is dirty.
- `SettingsSectionPage`
- `ShellSkeleton`: The app's frame, drawn before anything behind it has loaded: the sidebar and a page, as placeholders.
- `Sidebar`
- `TeamRoster`: Sidebar team list.
- `TypingIndicator`: Three dots that bounce in sequence, for whenever a teammate is mid-thought and the surface would otherwise look stalled.
- `useChartTheme`
- `useNavRailContext`: Children of `NavRail` can read the current collapse state and adapt their rendering (icons-only when collapsed, full labels when expanded).

### Layouts

- `AmbientBackground`
- `AppShell`
- `FocusLayout`: Full-bleed layout for focused, no-distractions surfaces (setup interview, post-create welcome, embedded wizards).
- `HostedPanel`: A side panel drawn in the frame's `PanelHost`, the whole height of the frame, rather than inside the page that opens it.
- `Page`: The standard centered page rail every dashboard-style screen sits inside: max-width wrapper, responsive padding, optional `PageHeader`, built-in error + loading slots, optional right-side detail panel.
- `PageRailContext`: Whether content sits in a `Page`'s rail, which already sets its width and padding: a section page shown in one adds neither again.
- `PageWidthToggle`: The page's own width toggle, where the page puts it, such as beside its header's actions; nothing outside a page that can be widened.
- `PanelChrome`: A side panel's own frame: its header with the way to close it, and its body scrolling under it.
- `PanelHost`: A frame's side panel, the whole height of the frame, beside its bar and page alike.
- `SplitScreen`: Two-pane layout: content, and a panel that slides in beside it when `isOpen`.
- `useIsInPageRail`
- `usePanelHost`: The frame's panel host, or null outside one.
- `WorkspaceShell`: Inset "workspace-in-a-window" layout.

### Hooks

- `useAnchorRect`: Where an element is on screen right now, kept current.
- `useAutoGrowTextarea`: Auto-grows a textarea to fit its content, capped at `maxHeight` pixels when given, as the value changes and again whenever its width does: one measured while a panel was still opening, narrow enough to wrap every word, would otherwise keep that height once the panel is wide.
- `useContentBoxSize`: An element's own content box — its size minus its own padding.
- `useDragPosition`: Lets an absolutely placed element (`ref`) be dragged about what holds it (its offset parent) by whatever takes the `handlers`, kept wholly inside it and remembered under `storageKey`.
- `useInView`: Whether an element is near the viewport.
- `useLayerStyle`: A theme layer style as an `sx` object.
- `useLocalStorage`: `useState` that persists to `localStorage` — survives a reload and a closed tab, and stays in sync across tabs via the `storage` event.
- `useRunPick`: A run of lines picked from a gutter, as on GitHub: press a line and drag to take a run, or shift-press to stretch the last pick.
- `useSessionStorage`: `useState` that persists to `sessionStorage` — survives a reload and a navigation, and is gone when the tab closes.
- `useTextStyle`: A theme text style as an `sx` object, for the kit `Text`, whose variant would otherwise win over the `textStyle` prop.
- `useWebStorage`: `useState` that persists to Web Storage.

## `@blacksmith/apps-ui/editors`

The code editors (Monaco) and rich-text and block editors (BlockNote): heavy, so only in the page that uses them.

### Editors

- `CodeEditor`: Code typed with highlighting and line numbers, indenting like an editor: Tab and Shift+Tab, Enter keeping the indent.
- `RichTextEditor`: Tiptap-powered WYSIWYG editor that round-trips markdown.
- `RichTextField`: A form field written as it will read, in markdown: the label, helper and error the other `*Field`s carry, around the rich text editor.
- `SourceDiff`: Two versions of a file side by side, read-only, in Monaco's diff view.
- `SourceEditor`: A whole file to edit, in Monaco: VS Code's own editor, with its find and replace, multiple cursors and folding, in the kit's colours and type.
- `useMarkdownValue`: Holds the editor, which keeps its own document, to a value the caller owns.

### Block editor

- `BlockDockTools`: The block tools of a doc's floating bar: a table, media, lists, any other block, and more (counts, font, undo, redo, copy).
- `BlockEditor`: A Notion-like document editor (BlockNote) in the kit's look: slash menu, drag handles, nested blocks, tables and checklists, with its formatting bar over the selected text.
- `DocMap`: A doc's map, over the left of the view it scrolls in: dashes at the edge, or its contents pinned open.
- `useBlockComment`: Commenting on selected text: starting one keeps the text highlighted and says where it sits in the view (given as `scrollRef`), for the comment's card to sit level with it; closing it lets the text go.
- `useBlockDock`: What a doc's floating bar does to its editor: put in a table, media, a list or any other block where the cursor is (as '/' does); and, under more, the doc's word and character counts (read when it opens), its font, undo, redo and copying it as markdown.
- `useBlockEditor`: A BlockNote editor holding `content`.
- `useBlockFollow`: Follows someone else's writing, such as the agent's, while `isFollowing`: each time `version` changes (the saved doc the editor shows), `reveal` is given the first block it changed.
- `useBlockThreads`: Where each thread's text sits down the scrolling view (`scrollRef`), painted as commented on: the chosen thread's more strongly, and a pending suggestion shown in it: the words it removes struck through, those it puts in after.
- `useDocMap`: A doc's map: its headings as they are written, the one being read as the view scrolls, jumping to one, and whether the map is pinned open beside the doc (remembered on this device).

## `@blacksmith/apps-ui/files`

The file viewers, with the office documents' renderers: heavy, so only in the page that uses them.

### File viewers

- `FileTypeIcon`: A file's kind at a glance: its glyph on a tile tinted the kind's colour, so a PDF reads as one before its name.
- `FileViewer`: A file, read in a big modal without leaving the page: a bar with its name and a way to open it in its own tab, over the file itself.
- `IconTile`: A glyph on a small rounded tile: tinted in its colour when it has one, quiet when it does not.
