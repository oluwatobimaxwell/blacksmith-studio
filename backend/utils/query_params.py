"""Reading numbers off a query string without trusting them."""


def bounded_int(request, name: str, *, default: int, maximum: int) -> int:
    """`?name=` as an int, clamped to 1..maximum, or `default`.

    Anything unparseable falls back to the default rather than raising.
    A caller who mistypes a limit wants the page they asked for with the
    usual number of rows on it, not a 400 — the parameter is a
    preference about presentation, and nothing downstream depends on the
    reader having spelled it correctly.

    The ceiling is the part that matters: an unbounded `limit` is an
    invitation to ask one endpoint for every row it can reach.
    """
    raw = request.query_params.get(name)
    if raw is None:
        return default
    try:
        value = int(raw)
    except (TypeError, ValueError):
        return default
    return max(1, min(value, maximum))
