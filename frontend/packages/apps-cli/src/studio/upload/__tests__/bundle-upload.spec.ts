import { CliError } from '../../../core/cli-error.js'
import { BundleUpload } from '../bundle-upload.js'
import { StudioApi } from '../../api/studio-api.js'
import { FakeStudio } from '../../../__tests__/fake-studio.js'

const BUNDLE = { name: 'acme.roadmap-1.0.0.zip', bytes: new Uint8Array([1, 2, 3]), files: ['manifest.json'] }
const APPS = '/api/organizations/w1/apps/bundles/'

describe('BundleUpload', () => {
  it("should put the bundle in the bucket with the key, then review and add it in the key's workspace", async () => {
    const studio = new FakeStudio()
      .answer(
        `POST ${APPS}upload/`,
        { upload_id: 'u1', put_url: 'https://bucket.test/put', headers: { 'x-amz-acl': 'private' } },
        201,
      )
      .answer('PUT /put', undefined)
      .answer(`POST ${APPS}review/`, { id: 'acme.roadmap', permissions: [] })
      .answer(`POST ${APPS}`, {}, 201)
    const upload = new BundleUpload(new StudioApi('https://studio.test', 'bsk_1.x', studio.fetch), 'w1')

    const id = await upload.put(BUNDLE)
    await upload.review(id)
    await upload.add(id, ['artifacts:change'])

    const [grant, put, review, add] = studio.calls
    expect(grant?.headers.Authorization).toBe('DeveloperKey bsk_1.x')
    expect(grant?.body).toEqual({ name: BUNDLE.name, size: 3 })
    expect(put?.headers).toEqual({ 'x-amz-acl': 'private' })
    expect(review?.body).toEqual({ upload: 'u1' })
    expect(add?.body).toEqual({ upload: 'u1', optional: ['artifacts:change'] })
  })

  it("should pass on Studio's own sentence when it refuses", async () => {
    const studio = new FakeStudio().answer(`POST ${APPS}review/`, { detail: 'Give this one a new version.' }, 400)
    const upload = new BundleUpload(new StudioApi('https://studio.test', 'k', studio.fetch), 'w1')

    await expect(upload.review('u1')).rejects.toThrow(new CliError('Give this one a new version.'))
  })
})
