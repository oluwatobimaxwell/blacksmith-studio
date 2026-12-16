/** A line of words: in a bulleted or numbered list, or plain, and its words after the list's marker. */
export interface WordLine {
  list?: 'bullet' | 'ordered'
  words: string
}

const BULLET = /^- (.*)$/
const NUMBERED = /^\d+\. (.*)$/

/** A line read for the list it is in: `- ` starts a bulleted one, `1. ` a numbered one. */
export function wordLineOf(line: string): WordLine {
  const bullet = BULLET.exec(line)
  if (bullet) return { list: 'bullet', words: bullet[1]! }
  const numbered = NUMBERED.exec(line)
  if (numbered) return { list: 'ordered', words: numbered[1]! }
  return { words: line }
}

/** Each line read, numbered lines counted from one wherever a run of them starts. */
export function wordLines(text: string): (WordLine & { number?: number })[] {
  let count = 0
  return text.split('\n').map((line) => {
    const read = wordLineOf(line)
    count = read.list === 'ordered' ? count + 1 : 0
    return read.list === 'ordered' ? { ...read, number: count } : read
  })
}

/** A line written back with its list's marker. */
export const writtenLine = (line: WordLine, number = 1) =>
  line.list === 'bullet' ? `- ${line.words}` : line.list === 'ordered' ? `${number}. ${line.words}` : line.words
