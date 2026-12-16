import { REPO_CONTENTS } from './repo-contents'

/** One file of the repository, as the file viewer reads it. */
export function repoFile(path: string) {
  const content = REPO_CONTENTS[path] ?? `# ${path}\n`
  return {
    path,
    content,
    size_bytes: content.length,
    lines: content.split('\n').length,
    encoding: 'utf-8',
    media_type: null,
    sha: `sha-${path}`,
  }
}
