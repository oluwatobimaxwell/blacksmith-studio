from django.http import Http404
from rest_framework.exceptions import ValidationError
from rest_framework.views import APIView

from apps.instance.exceptions import SetupRefused
from apps.instance.permissions import SetupOpen
from apps.instance.services.checks import CheckContext
from apps.instance.services.setup.setup_step import SetupStep


class SetupView(APIView):
    """Every setup endpoint: open only with the setup code, before setup is
    finished. A step that cannot be saved answers 400 with why, by field,
    as DRF's own validation errors do."""

    authentication_classes: list = []
    permission_classes = [SetupOpen]

    def handle_exception(self, exc):
        if isinstance(exc, SetupRefused):
            exc = ValidationError(exc.errors)
        return super().handle_exception(exc)

    def step_in(self, steps) -> SetupStep:
        """The step the address names; 404 unless it is one of `steps`."""
        try:
            step = SetupStep(self.kwargs['step'])
        except ValueError as exc:
            raise Http404 from exc
        if step not in steps:
            raise Http404
        return step

    def check_context(self) -> CheckContext:
        return CheckContext(request_host=self.request.get_host())
