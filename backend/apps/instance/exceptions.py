class SetupRefused(Exception):
    """A setup step that cannot be saved as given, with why, by field."""

    def __init__(self, errors: dict[str, str]) -> None:
        super().__init__('; '.join(f'{name}: {message}' for name, message in errors.items()))
        self.errors = errors
