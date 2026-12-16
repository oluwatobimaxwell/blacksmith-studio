# Direct uploads

**Status:** design · **Scope:** every file a person uploads (QA evidence, chat attachments, imports)

Files go straight to our bucket from whoever holds them, with signed access:
the app from the browser, an agent from its sandbox, and the server only for a
file it makes itself. The server never carries the bytes for anyone else. It
decides who may upload what and where, then checks what arrived before anything
refers to it. Every file is written this way, new or changed.

```
browser ── POST /api/uploads/ {purpose, owner, name, type, size} ──→ server
        ←── {upload_id, put_url, headers, expires_at} ──────────────  checks access + limits,
                                                                      picks the key, signs a PUT
browser ── PUT put_url (the file) ──────────────────────────────────→ bucket
browser ── the owning request, with upload_ids ────────────────────→ server
                                                                      HEADs each object, checks it
                                                                      matches the grant, attaches it
```

## Decisions

- **A grant, then a PUT.** `POST /api/uploads/` returns a presigned PUT URL
  that is good for 5 minutes. We use PUT rather than a POST policy because
  every S3-compatible provider we might use supports it.
- **Signed exactly.** The PUT signs the `Content-Type` and the exact
  `Content-Length` that were declared. A different type or size is refused
  by the bucket itself.
- **The server picks the key.** The key is
  `<purpose>/<project>/<upload_id>/<safe name>`. The client never chooses a
  path.
- **Access is checked at the grant.** The `owner` names the record the file
  is for, such as `{qa_case: id}` or `{conversation: id}`. The grant is
  refused unless the person could attach to that record now.
- **Limits per purpose, in one table on the server.** Allowed types, largest
  size, and most files per request:

  | purpose | types | size | per request |
  |---|---|---|---|
  | `qa_evidence` | image, video, PDF, plain text | 25 MB | 5 |
  | `chat_attachment` | as today | 20 MB | 10 |
  | `import` | CSV | 5 MB | 1 |
  | `artifact` | plain text (a page's HTML) | 1 MB | 1 |

- **Checked on attach, not trusted.** The owning request carries
  `upload_ids`. For each one, the server loads the grant and confirms:
  - it belongs to this person and this record;
  - it hasn't been attached already;
  - the object exists, by a HEAD request;
  - the object's size and type match what was declared.

  Only then does the owning row, such as `QaEvidence`, point at the key. The
  `FileField` stores the key, so `.url` and deletion work as they do today.
- **One `Upload` row per grant.** It records the ID, purpose, owner record,
  user, key, name, type, size, `state` (`granted` or `attached`) and
  `expires_at`.
- **Orphans are swept.** Every hour, beat deletes grants still `granted`
  24 hours after they were made, along with their objects.
- **Reading is unchanged.** The bucket stays private (`AWS_DEFAULT_ACL=private`).
  Serializers hand out the short-lived signed GET URLs that
  `AWS_QUERYSTRING_AUTH` already produces.
- **No bucket, no uploads.** Without `AWS_STORAGE_BUCKET_NAME`, a grant is
  refused with a plain message. There's no path through the server as a
  fallback. Development already uses a bucket.
- **The bucket's CORS** allows `PUT` from the app's origins, with the
  `Content-Type` header, and nothing else.

## Client

- One hook, `useDirectUpload(purpose, owner)`, handles upload for every
  surface. For each file it asks for a grant and PUTs the file with
  progress, and it can cancel. It returns the `upload_ids` for the owning
  request.
- Files start uploading when picked, so submitting is instant. Each file
  shows its own progress. A failed file can be retried or removed without
  losing the others.

## Out of scope

- Virus scanning. It would hang off attach, before `attached`, when needed.
- Resumable or multipart uploads for files over 100 MB.
- Image processing, such as thumbnails.

## Build order

1. `Upload`, the grant endpoint, the limits table, attach checks, and the
   sweep. Set the bucket's CORS.
2. `useDirectUpload`.
3. QA evidence first: the fail dialog with its text area and evidence
   picker. The multipart mark request built for it goes, before it ships.
4. Chat attachments move over, and their multipart path goes.
5. Imports move over.
