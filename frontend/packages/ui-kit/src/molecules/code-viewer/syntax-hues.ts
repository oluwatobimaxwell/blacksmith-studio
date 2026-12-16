/**
 * The vivid palette's colours by what they mark: VS Code's Dark Modern and Light Modern, its default themes, read from
 * their theme files. Shared by the viewer's Prism theme and the editor's Monaco one, so a file reads the same in
 * either, and as it does in VS Code.
 */
export interface SyntaxHues {
  plain: string
  comment: string
  punctuation: string
  /** Declarations and literals: `const`, `function`, `def`, `class`, `true`, `null`, `this`, `self`. */
  keyword: string
  /** Control flow and modules: `if`, `return`, `await`, `import`, `from`. */
  control: string
  type: string
  function: string
  /** Variables, properties, parameters, object keys. */
  variable: string
  /** `ALL_CAPS` names. */
  constant: string
  string: string
  number: string
  regex: string
  /** Markup tags and CSS selectors. */
  tag: string
  /** Markup attributes. */
  attribute: string
  operator: string
  deleted: string
  inserted: string
}

export const VIVID_HUES: Record<'light' | 'dark', SyntaxHues> = {
  light: {
    plain: '#3b3b3b',
    comment: '#008000',
    punctuation: '#3b3b3b',
    keyword: '#0000ff',
    control: '#af00db',
    type: '#267f99',
    function: '#795e26',
    variable: '#001080',
    constant: '#0070c1',
    string: '#a31515',
    number: '#098658',
    regex: '#811f3f',
    tag: '#800000',
    attribute: '#e50000',
    operator: '#000000',
    deleted: '#a31515',
    inserted: '#098658',
  },
  dark: {
    plain: '#cccccc',
    comment: '#6a9955',
    punctuation: '#cccccc',
    keyword: '#569cd6',
    control: '#c586c0',
    type: '#4ec9b0',
    function: '#dcdcaa',
    variable: '#9cdcfe',
    constant: '#4fc1ff',
    string: '#ce9178',
    number: '#b5cea8',
    regex: '#d16969',
    tag: '#569cd6',
    attribute: '#9cdcfe',
    operator: '#d4d4d4',
    deleted: '#ce9178',
    inserted: '#b5cea8',
  },
}
