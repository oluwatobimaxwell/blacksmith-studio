import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'
import { keepUpload } from '../uploaded'

const STORE = `${LEDGER.apiUrl}/probe-uploads`

/** Uploads straight to the bucket, as the server grants them: a grant, then the file put to its address and kept. */
export const ledgerUploadHandlers = [
  http.post(`${LEDGER.apiUrl}/api/uploads/`, () => {
    const id = `upload-${crypto.randomUUID()}`
    return HttpResponse.json(
      { upload_id: id, put_url: `${STORE}/${id}/`, headers: {}, expires_at: '2026-12-02T23:59:00Z' },
      { status: 201 },
    )
  }),
  http.put(`${STORE}/:id/`, async ({ params, request }) => {
    keepUpload(String(params.id), await request.blob())
    return new HttpResponse(null, { status: 200 })
  }),
]
