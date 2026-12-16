"""The health check both Python backends share."""

__all__ = ['PYTHON_HEALTH']

#: Any HTTP answer counts: a 400 for a host it does not serve still
#: means the server is up.
PYTHON_HEALTH = (
    'import urllib.request, urllib.error\n'
    'try:\n'
    '    urllib.request.urlopen("http://127.0.0.1:8000/api/schema/", timeout=4)\n'
    'except urllib.error.HTTPError:\n'
    '    pass\n'
)
