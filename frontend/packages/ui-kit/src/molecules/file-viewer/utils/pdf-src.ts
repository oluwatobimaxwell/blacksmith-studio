/** A PDF's address for the browser's reader, fitted to the frame's width with its own side panel folded away. */
export function pdfSrc(url: string): string {
  return `${url.split('#')[0]}#view=FitH&navpanes=0`
}
