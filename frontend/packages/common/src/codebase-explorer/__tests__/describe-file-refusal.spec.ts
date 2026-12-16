/**
 * What the page says when a file will not open.
 *
 * The page used to print the server's sentence under the heading
 * "Nothing to show", which was wrong about what happened — the file
 * exists — and buried the one useful next step mid-sentence.
 */
import { describe, expect, it } from 'vitest'
import { describeFileRefusal } from '../utils/describe-file-refusal'

describe('describeFileRefusal', () => {
  it('should send somebody to GitHub for a file that is really there', () => {
    for (const code of ['too_large', 'too_long', 'binary']) {
      expect(describeFileRefusal(code, null).showGithub).toBe(true)
    }
  })

  it('should not send somebody to GitHub where GitHub cannot help', () => {
    // A missing file is missing there too, and a repository still
    // being fetched has nothing to do with GitHub being reachable.
    for (const code of ['not_found', 'sandbox_not_built_yet', 'no_repo_connected']) {
      expect(describeFileRefusal(code, null).showGithub).toBe(false)
    }
  })

  it('should say what happened rather than that nothing happened', () => {
    expect(describeFileRefusal('too_long', null).title).toBe('Too big to open here')
    expect(describeFileRefusal('binary', null).title).toBe('Not a text file')
  })

  it('should keep the server sentence where the server knows best', () => {
    // The gates name the exact thing that is missing and what
    // unblocks it; a paraphrase would only be vaguer.
    const refusal = describeFileRefusal('github_app_not_installed', 'The team cannot read the repository until it is.')

    expect(refusal.detail).toBe('The team cannot read the repository until it is.')
  })

  it('should fall back to the server sentence for a reason it does not know', () => {
    expect(describeFileRefusal('something_new', 'Could not read it.')).toEqual({
      title: 'That file could not be read',
      detail: 'Could not read it.',
      showGithub: false,
    })
  })

  it('should still say something with no reason and no sentence', () => {
    expect(describeFileRefusal(null, null).detail).toBe('That file could not be read.')
  })
})
