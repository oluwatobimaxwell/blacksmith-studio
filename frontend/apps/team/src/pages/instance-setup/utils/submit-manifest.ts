/** Sends the browser to GitHub with the App's manifest, as GitHub's manifest flow takes it: a form post. */
export function submitManifest(postUrl: string, manifest: unknown): void {
  const form = document.createElement('form')
  form.method = 'post'
  form.action = postUrl
  const field = document.createElement('input')
  field.type = 'hidden'
  field.name = 'manifest'
  field.value = JSON.stringify(manifest)
  form.appendChild(field)
  document.body.appendChild(form)
  form.submit()
}
