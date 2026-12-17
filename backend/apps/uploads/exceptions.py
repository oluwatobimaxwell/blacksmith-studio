"""`UploadRefused` — why a file may not be uploaded or attached, said plainly."""

__all__ = ['UploadRefused']

from utils.refusal import Refusal


class UploadRefused(Refusal):
    """Its message is written for the person uploading."""
