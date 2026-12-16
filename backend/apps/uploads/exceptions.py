"""`UploadRefused` — why a file may not be uploaded or attached, said plainly."""

__all__ = ['UploadRefused']


class UploadRefused(Exception):
    """Its message is written for the person uploading."""
