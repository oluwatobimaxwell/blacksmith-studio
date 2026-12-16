export type BlockEditorFont = 'sans' | 'serif' | 'mono'

/** The typefaces a doc can be read in: the kit's own sans and mono, and the system's book serif. */
export const BLOCK_EDITOR_FONTS: { value: BlockEditorFont; label: string; family: string }[] = [
  { value: 'sans', label: 'Sans', family: 'var(--chakra-fonts-body)' },
  { value: 'serif', label: 'Serif', family: "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif" },
  { value: 'mono', label: 'Mono', family: 'var(--chakra-fonts-mono)' },
]

/** The CSS font family of a doc's typeface. */
export function blockEditorFontFamily(font: BlockEditorFont): string {
  return (BLOCK_EDITOR_FONTS.find((option) => option.value === font) ?? BLOCK_EDITOR_FONTS[0]!).family
}
