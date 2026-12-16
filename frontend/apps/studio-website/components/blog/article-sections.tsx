'use client'

import type { Post } from '@/data/blog/post'
import { postSegments } from '@/lib/post-segments'
import { ArticleBody } from './article-body'
import { PostDiagramFrame } from './post-diagram-frame'
import { PostFigureFrame } from './post-figure-frame'

const GAP = { base: 'xl', md: 'xxl' }

/** A run of an article's Markdown, with its figures and diagrams set in where it places them. */
export function ArticleSections({ markdown, post }: { markdown: string; post: Post }) {
  return (
    <>
      {postSegments(markdown, post.figures, post.diagrams).map((segment, index) => {
        if ('figure' in segment) {
          return <PostFigureFrame key={segment.figure.id} figure={segment.figure} wallpaper={post.wallpaper} my={GAP} />
        }
        if ('diagram' in segment) {
          return (
            <PostDiagramFrame
              key={segment.diagram.id}
              diagram={segment.diagram.id}
              wallpaper={post.wallpaper}
              caption={segment.diagram.caption}
              my={GAP}
            />
          )
        }
        return <ArticleBody key={index} markdown={segment.markdown} />
      })}
    </>
  )
}
