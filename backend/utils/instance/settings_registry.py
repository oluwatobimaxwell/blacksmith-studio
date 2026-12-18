"""Every value the setup wizard can save, by group."""

from __future__ import annotations

from utils.instance.instance_setting import InstanceSetting

SITE = (
    InstanceSetting('SITE_URL'),
    InstanceSetting('TEAM_APP_URL'),
)

#: Values the wizard does not ask for: their defaults work inside the stack, and an owner who runs it otherwise can
#: still set them.
INTERNAL = (
    InstanceSetting('MODEL_GATE_URL'),
)

STORAGE = (
    InstanceSetting('AWS_STORAGE_BUCKET_NAME'),
    InstanceSetting('AWS_S3_ENDPOINT_URL'),
    InstanceSetting('AWS_S3_REGION_NAME'),
    InstanceSetting('AWS_ACCESS_KEY_ID'),
    InstanceSetting('AWS_SECRET_ACCESS_KEY', secret=True),
)

SIGN_IN = (
    InstanceSetting('SIGN_IN_METHOD'),
    InstanceSetting('FIREBASE_API_KEY'),
    InstanceSetting('FIREBASE_AUTH_DOMAIN'),
    InstanceSetting('FIREBASE_PROJECT_ID'),
    InstanceSetting('FIREBASE_APP_ID'),
    InstanceSetting('FIREBASE_SERVICE_ACCOUNT', secret=True),
)

AI = (
    InstanceSetting('DEEPSEEK_API_KEY', secret=True),
    InstanceSetting('ANTHROPIC_API_KEY', secret=True),
    InstanceSetting('OPENAI_API_KEY', secret=True),
    InstanceSetting('XAI_API_KEY', secret=True),
)

GITHUB = (
    InstanceSetting('GITHUB_APP_ID'),
    InstanceSetting('GITHUB_APP_SLUG'),
    InstanceSetting('GITHUB_APP_PRIVATE_KEY', secret=True),
    InstanceSetting('GITHUB_WEBHOOK_SECRET', secret=True),
    InstanceSetting('GITHUB_CLIENT_ID'),
    InstanceSetting('GITHUB_CLIENT_SECRET', secret=True),
)

EMAIL = (
    InstanceSetting('EMAIL_HOST'),
    InstanceSetting('EMAIL_PORT'),
    InstanceSetting('EMAIL_HOST_USER'),
    InstanceSetting('EMAIL_HOST_PASSWORD', secret=True),
    InstanceSetting('DEFAULT_FROM_EMAIL'),
)

ERRORS = (
    InstanceSetting('SENTRY_DSN', secret=True),
)

INSTANCE_SETTINGS: dict[str, InstanceSetting] = {
    setting.name: setting for group in (SITE, INTERNAL, STORAGE, SIGN_IN, AI, GITHUB, EMAIL, ERRORS) for setting in group
}
