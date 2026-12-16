import { Box } from '@chakra-ui/react'
import { Minus } from 'lucide-react'
import {
  DjangoMark,
  ExpressMark,
  FastApiMark,
  JavaMark,
  NodeMark,
  PythonMark,
  ReactMark,
  SpringMark,
  VueMark,
  type MarkProps,
} from './marks'

type Mark = (props: MarkProps) => React.ReactElement

/** Keyed by the value the server serves, which is the CLI's own word
 *  for the framework. A value with no mark gets none rather than a
 *  guess: the day another is added, an unfamiliar row with a label
 *  and no logo is honest, and the wrong logo is not.
 *
 *  The runtimes are in here with the frameworks because
 *  they are drawn to the same rules and read in the same lists — the
 *  codebase view names what a project is written in and then what has
 *  to be installed to run it, one under the other. */
const MARKS: Record<string, Mark> = {
  django: DjangoMark,
  express: ExpressMark,
  fastapi: FastApiMark,
  spring: SpringMark,
  react: ReactMark,
  node: NodeMark,
  python: PythonMark,
  java: JavaMark,
  vue: VueMark,
}

interface FrameworkMarkProps extends MarkProps {
  /** `django`, `express`, `fastapi`, `spring`, `react`, or blank for "no half here". */
  value: string
}

/**
 * The logo beside a framework's name.
 *
 * Blank is a value like the others and gets a mark of its own: a row
 * saying "no backend" with an empty gutter where every other row has a
 * logo reads as a row that failed to load.
 */
export function FrameworkMark({ value, size = 18, title }: FrameworkMarkProps) {
  const Mark = MARKS[value]

  if (!Mark) {
    return (
      <Box
        as="span"
        display="inline-flex"
        boxSize={`${size}px`}
        alignItems="center"
        justifyContent="center"
        color="ink.faint"
        aria-hidden
      >
        <Minus size={size - 4} strokeWidth={2} />
      </Box>
    )
  }

  return <Mark size={size} title={title ?? value} />
}
