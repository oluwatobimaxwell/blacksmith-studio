import { Box, type BoxProps } from '@chakra-ui/react'
import { isValidElement, memo, useMemo, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Heading } from '../../atoms/heading'
import { Link } from '../../atoms/link'
import { CodeViewer, toCodeViewerLanguage } from '../code-viewer'

export interface MarkdownProps extends Omit<BoxProps, 'children'> {
  children: string
  /** Merge with the default component map; pass to swap any tag's renderer. */
  components?: Components
}

const DEFAULT_COMPONENTS: Components = {
  p: ({ node: _node, ...props }) => (
    <Box
      as="p"
      lineHeight="1.65"
      sx={{
        '&:not(:last-child)': { marginBottom: '8px' },
      }}
      {...props}
    />
  ),
  h1: ({ node: _node, ...props }) => <Heading as="h1" size="md" mt="md" mb="sm" {...props} />,
  h2: ({ node: _node, ...props }) => <Heading as="h2" size="sm" mt="md" mb="sm" {...props} />,
  h3: ({ node: _node, ...props }) => <Heading as="h3" size="xs" mt="sm" mb="xs" {...props} />,
  h4: ({ node: _node, ...props }) => <Box as="h4" fontSize="0.95em" fontWeight={600} mt="sm" mb="xs" {...props} />,
  ul: ({ node: _node, ...props }) => <Box as="ul" pl="22px" my="6px" sx={{ listStyleType: 'disc' }} {...props} />,
  ol: ({ node: _node, ...props }) => <Box as="ol" pl="22px" my="6px" sx={{ listStyleType: 'decimal' }} {...props} />,
  li: ({ node: _node, ...props }) => (
    <Box
      as="li"
      pl="2px"
      sx={{ '&:not(:last-child)': { marginBottom: '4px' }, '&::marker': { color: 'ink.faint' } }}
      {...props}
    />
  ),
  a: ({ node: _node, href, children, ...props }) => (
    <Link href={href ?? '#'} isExternal {...props}>
      {children}
    </Link>
  ),
  blockquote: ({ node: _node, ...props }) => (
    <Box as="blockquote" pl="md" borderLeft="3px solid" borderColor="border" color="ink.muted" my="sm" {...props} />
  ),
  // A fenced block is rendered by `CodeViewer` — highlighting, a
  // language caption, and its own copy button. Handled here on `pre`
  // rather than on `code` because react-markdown nests `code` inside
  // `pre`: returning the viewer from `code` would leave it wrapped in
  // a second, redundant frame.
  pre: ({ node: _node, children, ...props }) => {
    const fence = readFence(children)
    if (!fence) {
      return (
        <Box
          as="pre"
          bg="surface.subtle"
          p="md"
          borderRadius="md"
          overflowX="auto"
          fontFamily="mono"
          fontSize="0.92em"
          my="sm"
          {...props}
        >
          {children}
        </Box>
      )
    }
    return (
      <CodeViewer
        code={fence.code}
        language={toCodeViewerLanguage(fence.language)}
        // The caption keeps the fence's own spelling ("go", "rb"), so
        // a language we don't tokenise is still labelled honestly. A bare
        // fence is captioned as text, so its copy button sits in a header
        // rather than over the code.
        label={fence.language || BARE_FENCE_LABEL}
        // Prose runs narrow and these snippets run short: numbering
        // every line costs width and reads as noise next to text.
        showLineNumbers={false}
        h="auto"
        my="sm"
        borderRadius="md"
        borderWidth="1px"
        borderColor="border.subtle"
        overflow="hidden"
      />
    )
  },
  code: ({ node: _node, className, ...props }) => {
    const isBlock = !!className && className.startsWith('language-')
    if (isBlock) {
      return <Box as="code" className={className} {...props} />
    }
    // Sits in the line on a quiet ground rather than boxed; a long one
    // breaks where it must, each piece keeping its ground.
    return (
      <Box
        as="code"
        bg="surface.raised"
        color="ink"
        px="5px"
        py="1px"
        mx="1px"
        borderRadius="4px"
        fontFamily="mono"
        fontSize="0.86em"
        sx={{ overflowWrap: 'anywhere', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}
        {...props}
      />
    )
  },
  hr: ({ node: _node, ...props }) => (
    <Box as="hr" my="md" borderTop="1px solid" borderColor="border.subtle" {...props} />
  ),
  table: ({ node: _node, children, ...props }) => (
    <Box overflowX="auto" my="sm">
      <Box as="table" w="full" sx={{ borderCollapse: 'collapse' }} {...props}>
        {children}
      </Box>
    </Box>
  ),
  th: ({ node: _node, ...props }) => (
    <Box
      as="th"
      textAlign="left"
      px="sm"
      py="6px"
      borderBottom="1px solid"
      borderColor="border"
      fontWeight={600}
      fontSize="0.95em"
      {...props}
    />
  ),
  td: ({ node: _node, ...props }) => (
    <Box as="td" px="sm" py="6px" borderBottom="1px solid" borderColor="border.subtle" fontSize="0.95em" {...props} />
  ),
  strong: ({ node: _node, ...props }) => <Box as="strong" fontWeight={600} {...props} />,
  em: ({ node: _node, ...props }) => <Box as="em" fontStyle="italic" {...props} />,
  del: ({ node: _node, ...props }) => <Box as="del" textDecoration="line-through" opacity={0.7} {...props} />,
}

const PLUGINS = [remarkGfm]

/** The caption of a fence opened with no language. */
const BARE_FENCE_LABEL = 'text'

interface Fence {
  code: string
  /** As written in the fence, or `''` when it was opened bare. */
  language: string
}

/**
 * Pull the source and language out of the `<code>` element
 * react-markdown nests inside `<pre>`.
 *
 * Returns null when the shape isn't the expected single code child —
 * hand-authored HTML can put anything in a `<pre>`, and that case
 * falls back to rendering the children as-is rather than guessing.
 */
function readFence(children: ReactNode): Fence | null {
  if (!isValidElement(children)) return null
  const props = children.props as {
    className?: string
    children?: ReactNode
  }
  const code = flattenText(props.children)
  if (!code.trim()) return null
  const match = /language-([\w-]+)/.exec(props.className ?? '')
  return { code, language: match?.[1] ?? '' }
}

function flattenText(node: ReactNode): string {
  if (typeof node === 'string') return node
  if (typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(flattenText).join('')
  return ''
}

/**
 * Renders Markdown using kit primitives. Inherits text color from its
 * parent so it composes inside chat bubbles, callouts, and other
 * contexts where the surrounding tone sets the colour.
 *
 * GFM extras (tables, task lists, autolinks, strikethrough) are on by
 * default via `remark-gfm`.
 */
export const Markdown = memo(function Markdown({ children, components, ...rest }: MarkdownProps) {
  const merged = useMemo(
    () => (components ? { ...DEFAULT_COMPONENTS, ...components } : DEFAULT_COMPONENTS),
    [components],
  )
  // Parsing is the expensive part, so the parsed tree is kept until the text
  // or the components change: a parent redrawing for anything else reuses it.
  const body = useMemo(
    () => (
      <ReactMarkdown remarkPlugins={PLUGINS} components={merged}>
        {children}
      </ReactMarkdown>
    ),
    [children, merged],
  )
  return (
    <Box color="inherit" {...rest}>
      {body}
    </Box>
  )
})
