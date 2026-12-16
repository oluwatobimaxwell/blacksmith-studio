"""Concrete credential providers. Each module owns one source; the
registry (in the parent package) composes them into chains."""

from .app_install import AppInstallProvider
from .user_oauth import UserOAuthProvider

__all__ = ['AppInstallProvider', 'UserOAuthProvider']
