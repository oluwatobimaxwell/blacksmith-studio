"""`UploadCorsRule`: the bucket CORS rule that lets browsers upload straight
to the bucket from the app's address, through signed links, and read files
back into a page."""

from __future__ import annotations


class UploadCorsRule:
    #: Ours among the bucket's rules: replaced when set, the rest left alone.
    ID = 'direct-uploads'
    METHODS = ('PUT', 'GET')

    @classmethod
    def for_origins(cls, origins: list[str]) -> dict:
        return {
            'ID': cls.ID,
            'AllowedMethods': list(cls.METHODS),
            'AllowedOrigins': origins,
            'AllowedHeaders': ['Content-Type'],
            'MaxAgeSeconds': 3600,
        }
