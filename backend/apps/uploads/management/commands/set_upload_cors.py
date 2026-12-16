"""`manage.py set_upload_cors` — let the app's origins PUT straight into the bucket, and read files back into a page
(design review draws on a stored screenshot in a canvas, which needs the read to be allowed)."""

from __future__ import annotations

from django.conf import settings
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError

from apps.uploads.services import Bucket
from apps.uploads.services.upload_cors_rule import UploadCorsRule


class Command(BaseCommand):
    help = "Allow this environment's origins (CORS_ALLOWED_ORIGINS) to PUT uploads into the bucket and GET them back."

    def add_arguments(self, parser) -> None:
        parser.add_argument('--dry-run', action='store_true', help='Print our rule without setting it.')

    def handle(self, *args, dry_run: bool = False, **options) -> None:
        if not Bucket.configured():
            raise CommandError('No bucket is set up (AWS_STORAGE_BUCKET_NAME).')
        origins = list(getattr(settings, 'CORS_ALLOWED_ORIGINS', []) or [])
        if not origins:
            raise CommandError('CORS_ALLOWED_ORIGINS is empty: there is no origin to allow.')

        if dry_run:
            self.stdout.write(str(UploadCorsRule.for_origins(origins)))
            return

        from botocore.exceptions import ClientError

        bucket = default_storage.bucket_name
        try:
            Bucket(default_storage).allow_uploads_from(origins)
        except ClientError as exc:
            # S3-compatible storage such as Supabase's keeps CORS to itself, and answers with whatever error it has.
            raise CommandError(
                f'{bucket} would not take CORS rules ({exc.response.get("Error", {}).get("Code", "refused")}). '
                f'This storage sets its own: check that it lets {", ".join(origins)} PUT and GET.',
            ) from exc
        self.stdout.write(self.style.SUCCESS(f'{bucket} takes uploads from {", ".join(origins)}.'))
