"""`ArchiveBucket` — signed access to sandbox archives in the bucket."""

from __future__ import annotations

from apps.uploads.services import Bucket

__all__ = ['ArchiveBucket']

#: Long enough for one part, or a whole download, to move; short enough that a
#: leaked URL soon dies.
SIGNED_SECONDS = 2 * 3600


class ArchiveBucket(Bucket):
    """A multipart upload the backend opens and completes, with a signed URL
    per part for the launcher to send the bytes to, and a signed GET to bring
    them back. The bucket's credentials never leave here."""

    def begin(self, key: str) -> str:
        return self._client().create_multipart_upload(Bucket=self._storage.bucket_name, Key=key)['UploadId']

    def part_urls(self, key: str, upload_id: str, count: int) -> list[str]:
        return [
            self._client().generate_presigned_url(
                'upload_part',
                Params={'Bucket': self._storage.bucket_name, 'Key': key, 'UploadId': upload_id, 'PartNumber': number},
                ExpiresIn=SIGNED_SECONDS,
            )
            for number in range(1, count + 1)
        ]

    def complete(self, key: str, upload_id: str, etags: list[str]) -> None:
        self._client().complete_multipart_upload(
            Bucket=self._storage.bucket_name, Key=key, UploadId=upload_id,
            MultipartUpload={'Parts': [{'ETag': etag, 'PartNumber': number} for number, etag in enumerate(etags, 1)]},
        )

    def abort(self, key: str, upload_id: str) -> None:
        self._client().abort_multipart_upload(Bucket=self._storage.bucket_name, Key=key, UploadId=upload_id)

    def read_url(self, key: str) -> str:
        return self._client().generate_presigned_url(
            'get_object', Params={'Bucket': self._storage.bucket_name, 'Key': key}, ExpiresIn=SIGNED_SECONDS,
        )
