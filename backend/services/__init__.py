"""Services that are not Django apps.

An app owns models, migrations and URLs. What lives here owns a
capability instead — something the apps call, with no schema of its
own and no place in `INSTALLED_APPS`.
"""
