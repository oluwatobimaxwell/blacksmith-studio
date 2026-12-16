/** Enough of a spreadsheet to see the shape of the data. Past this
 *  somebody wants the file, not a look at it. */
const MAX_ROWS = 500

export interface DelimitedTable {
  header: string[]
  rows: string[][]
  /** True when the file held more rows than are shown. */
  truncated: boolean
}

/**
 * A comma- or tab-separated file, as a table.
 *
 * Hand-written rather than a parser dependency because the whole job
 * is one pass over the characters, and the part that actually matters
 * is the quoting: a seed file with an address in it has commas inside
 * quotes, and a naive `split(',')` turns one row into three. Quoted
 * fields may also span newlines and may contain `""` for a literal
 * quote, both of which are in the format and both of which a split
 * gets wrong.
 */
export function parseDelimited(text: string, delimiter: string = ','): DelimitedTable {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  const endField = () => {
    row.push(field)
    field = ''
  }
  const endRow = () => {
    endField()
    rows.push(row)
    row = []
  }

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]

    if (quoted) {
      if (char === '"') {
        // `""` inside a quoted field is one literal quote, not the end
        // of the field.
        if (text[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        field += char
      }
      continue
    }

    if (char === '"' && field === '') {
      quoted = true
    } else if (char === delimiter) {
      endField()
    } else if (char === '\n') {
      endRow()
    } else if (char !== '\r') {
      field += char
    }
  }

  // Whatever the last line left behind, unless the file ended on a
  // newline and there is nothing in hand.
  if (field !== '' || row.length > 0) endRow()

  const [header = [], ...body] = rows

  return {
    header,
    rows: body.slice(0, MAX_ROWS),
    truncated: body.length > MAX_ROWS,
  }
}
