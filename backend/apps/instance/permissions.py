from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import BasePermission

SETUP_CODE_HEADER = 'HTTP_X_SETUP_CODE'


class SetupOpen(BasePermission):
    """The setup endpoints: there only while a self-hosted instance is not
    set up (404 after), and only to whoever has the setup code."""

    message = 'That setup code is not right. It was printed by the installer; `manage.py setup_code` prints a new one.'

    def has_permission(self, request, view) -> bool:
        from apps.instance.services.setup import SetupProgress
        from apps.instance.services.setup_code import SetupCode

        if not SetupProgress.needs_setup():
            raise NotFound
        if not SetupCode.matches(request.META.get(SETUP_CODE_HEADER, '')):
            raise PermissionDenied(self.message)
        return True
