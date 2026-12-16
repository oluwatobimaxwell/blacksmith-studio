"""Which saved values each step collects, and which steps setup needs."""

from __future__ import annotations

from utils.instance import settings_registry as registry

from apps.instance.services.setup.setup_step import SetupStep

STEP_SETTINGS = {
    SetupStep.ADDRESS: registry.SITE,
    SetupStep.STORAGE: registry.STORAGE,
    SetupStep.SIGN_IN: registry.SIGN_IN,
    SetupStep.AI: registry.AI,
    SetupStep.GITHUB: registry.GITHUB,
    SetupStep.EMAIL: registry.EMAIL,
    SetupStep.ERRORS: registry.ERRORS,
}

#: Values a step cannot be saved without.
REQUIRED_SETTINGS = {
    SetupStep.ADDRESS: ('SITE_URL', 'TEAM_APP_URL'),
    SetupStep.STORAGE: ('AWS_STORAGE_BUCKET_NAME', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'),
    SetupStep.SIGN_IN: (
        'FIREBASE_API_KEY', 'FIREBASE_AUTH_DOMAIN', 'FIREBASE_PROJECT_ID', 'FIREBASE_APP_ID',
        'FIREBASE_SERVICE_ACCOUNT',
    ),
    SetupStep.AI: ('DEEPSEEK_API_KEY',),
    SetupStep.EMAIL: ('EMAIL_HOST', 'EMAIL_PORT', 'DEFAULT_FROM_EMAIL'),
}

#: Steps setup cannot finish without. GitHub and Errors can be skipped.
REQUIRED_STEPS = (
    SetupStep.CHECKS, SetupStep.ADDRESS, SetupStep.STORAGE, SetupStep.SIGN_IN,
    SetupStep.OWNER, SetupStep.AI, SetupStep.EMAIL, SetupStep.WORKSPACE,
)
