/**
 * Reading a data file as a table.
 *
 * The quoting is the whole reason this exists. A seed file with an
 * address in it has commas inside quotes, and a `split(',')` turns
 * one row into three — which looks like working code right up until
 * the data has a comma in it.
 */
import { describe, expect, it } from 'vitest'
import { parseDelimited } from '../utils/parse-delimited'

describe('parseDelimited', () => {
  it('should take the first line as the header', () => {
    const table = parseDelimited('name,email\nAda,ada@example.com\n')

    expect(table.header).toEqual(['name', 'email'])
    expect(table.rows).toEqual([['Ada', 'ada@example.com']])
  })

  it('should keep a quoted field whole when it contains the delimiter', () => {
    const table = parseDelimited('name,address\nAda,"12 Bank St, Leeds"\n')

    expect(table.rows[0]).toEqual(['Ada', '12 Bank St, Leeds'])
  })

  it('should read a doubled quote as one literal quote', () => {
    const table = parseDelimited('note\n"she said ""no"""\n')

    expect(table.rows[0]).toEqual(['she said "no"'])
  })

  it('should let a quoted field run across a line break', () => {
    const table = parseDelimited('note\n"line one\nline two"\n')

    expect(table.rows).toHaveLength(1)
    expect(table.rows[0]?.[0]).toBe('line one\nline two')
  })

  it('should read a tab-separated file when told the delimiter', () => {
    const table = parseDelimited('name\temail\nAda\tada@example.com\n', '\t')

    expect(table.header).toEqual(['name', 'email'])
  })

  it('should keep empty fields rather than dropping them', () => {
    // A blank cell is data: the column still has to line up.
    const table = parseDelimited('a,b,c\n1,,3\n')

    expect(table.rows[0]).toEqual(['1', '', '3'])
  })

  it('should not invent a trailing row from the final newline', () => {
    const table = parseDelimited('a\n1\n')

    expect(table.rows).toHaveLength(1)
  })

  it('should say when there was more of the file than it shows', () => {
    const many = ['n', ...Array.from({ length: 600 }, (_, i) => String(i))]
    const table = parseDelimited(many.join('\n'))

    expect(table.rows).toHaveLength(500)
    expect(table.truncated).toBe(true)
  })

  it('should survive a file with nothing in it', () => {
    expect(parseDelimited('')).toEqual({
      header: [],
      rows: [],
      truncated: false,
    })
  })
})
