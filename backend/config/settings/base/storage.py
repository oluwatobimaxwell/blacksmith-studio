"""
Media uploads + storage backend selection.

Every `FileField` writes through django-storages when
`AWS_STORAGE_BUCKET_NAME` is set; otherwise we fall back to local disk
under `MEDIA_ROOT`. `FileField.url` works in both modes, so calling
code never has to branch.

For S3-compatible providers (Contabo, R2, MinIO, etc.), set
`AWS_S3_ENDPOINT_URL` to the API root WITHOUT the bucket suffix.

A self-hosted instance (usage mode) always stores in a bucket, the one
saved in its setup wizard unless the environment names one; the storage
follows `utils.instance.InstanceValues`, so a saved bucket needs no restart.
"""

from config.settings.base.__utils__ import flag, text
from config.settings.base.core import BASE_DIR

AWS_STORAGE_BUCKET_NAME = text('AWS_STORAGE_BUCKET_NAME')
AWS_ACCESS_KEY_ID = text('AWS_ACCESS_KEY_ID')
AWS_SECRET_ACCESS_KEY = text('AWS_SECRET_ACCESS_KEY')
AWS_S3_REGION_NAME = text('AWS_S3_REGION_NAME')
AWS_S3_ENDPOINT_URL = text('AWS_S3_ENDPOINT_URL')
AWS_S3_CUSTOM_DOMAIN = text('AWS_S3_CUSTOM_DOMAIN')
AWS_S3_ADDRESSING_STYLE = text('AWS_S3_ADDRESSING_STYLE', 'path')
AWS_S3_SIGNATURE_VERSION = text('AWS_S3_SIGNATURE_VERSION', 's3v4')
AWS_DEFAULT_ACL = text('AWS_DEFAULT_ACL', 'private')
AWS_QUERYSTRING_AUTH = (
    flag('AWS_QUERYSTRING_AUTH', default=True)
)
AWS_QUERYSTRING_EXPIRE = int(
    text('AWS_QUERYSTRING_EXPIRE', '3600'),
)

MEDIA_URL = 'media/'
MEDIA_ROOT = BASE_DIR / 'media'

AWS_S3_FILE_OVERWRITE = False
# Browsers may keep a file for as long as its signed link lasts.
AWS_S3_OBJECT_PARAMETERS = {'CacheControl': f'private, max-age={AWS_QUERYSTRING_EXPIRE}'}

if AWS_STORAGE_BUCKET_NAME or text('BILLING_MODE').lower() == 'usage':
    STORAGES = {
        'default': {
            # Signed links stay the same while valid, so files cache.
            'BACKEND': 'utils.storages.instance_s3_storage.InstanceS3Storage',
        },
        'staticfiles': {
            'BACKEND': (
                'django.contrib.staticfiles.storage.'
                'StaticFilesStorage'
            ),
        },
    }
