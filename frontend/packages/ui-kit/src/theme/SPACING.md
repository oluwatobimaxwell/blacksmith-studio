# Named token scales

All listed props accept their named tokens via `theme`. Prefer named tokens
over literal values in new code.

## Spacing

Props: `m`, `mb`, `mt`, `mx`, `my`, `ml`, `mr`, `p`, `pb`, `pt`, `px`, `py`,
`pl`, `pr`, `gap`, `spacing`.

| token   | px  |
| ------- | --- |
| `none`  | 0   |
| `xs`    | 4   |
| `sm`    | 8   |
| `md`    | 16  |
| `lg`    | 24  |
| `xl`    | 32  |
| `xxl`   | 48  |
| `xxxl`  | 64  |
| `xxxxl` | 96  |

Negatives are not in the scale — use `mx="-16px"` if you must.

## Border radii

Prop: `borderRadius` (and per-corner variants).

| token  | px   |
| ------ | ---- |
| `none` | 0    |
| `xs`   | 5    |
| `sm`   | 7    |
| `md`   | 10   |
| `lg`   | 14   |
| `xl`   | 18   |
| `xxl`  | 24   |
| `pill` | 9999 |

`pill` is the alias for `full` — use it for chip/pill-shaped elements.

## Shadows

Prop: `boxShadow`.

| token   | use                        |
| ------- | -------------------------- |
| `none`  | remove a shadow            |
| `xs`    | barely-there lift          |
| `sm`    | default card               |
| `md`    | elevated card              |
| `lg`    | popovers, dropdowns        |
| `xl`    | hero / modal lift          |
| `edge`  | inset highlight (top edge) |
| `focus` | the canonical focus ring   |

## Line heights

Prop: `lineHeight`.

| token     | value | use                        |
| --------- | ----- | -------------------------- |
| `none`    | 1     | hero numbers               |
| `tight`   | 1.1   | display / cover titles     |
| `snug`    | 1.25  | page-section titles        |
| `normal`  | 1.5   | body text                  |
| `relaxed` | 1.65  | nested paragraphs in cards |
| `loose`   | 1.7   | long-form prose            |

## Letter spacings

Prop: `letterSpacing`.

| token     | value    | use                        |
| --------- | -------- | -------------------------- |
| `tighter` | -0.04em  | 4xl headings (cover title) |
| `tight`   | -0.025em | 2xl/3xl headings           |
| `snug`    | -0.018em | medium headings            |
| `normal`  | -0.005em | body / default UI          |
| `none`    | 0        | uppercase eyebrows         |
| `wide`    | 0.04em   | small labels               |
| `wider`   | 0.06em   | mono eyebrows              |
| `widest`  | 0.1em    | section eyebrows           |

## Rules

1. Prefer named tokens. `mb="md"` over `mb={4}`.
2. Round to nearest token; raw values are an escape hatch.
3. `theme/components/*.ts` keep design-spec pixel values where precision
   matters — but use named tokens if the value already matches.
