import { UntrustedHtmlFrame } from '@blacksmith/ui-kit'

/** A complete document from the repository, framed the way every other untrusted document in the product is. */
export function HtmlPreview({ path, content }: { path: string; content: string }) {
  return <UntrustedHtmlFrame html={content} title={`${path}, rendered`} minH="320px" />
}
