"""Reports as the scanners write them, cut down to what is read."""

from __future__ import annotations

import json

TREE = '/scan/tree'

OSV = json.dumps({'results': [{
    'source': {'path': '/scan/tree/backend/requirements.txt', 'type': 'lockfile'},
    'packages': [{
        'package': {'name': 'django', 'version': '3.2.0', 'ecosystem': 'PyPI'},
        'groups': [
            {'ids': ['GHSA-xpfp-f569-q3p2', 'PYSEC-2021-109'], 'aliases': ['CVE-2021-35042'], 'max_severity': '9.8'},
            {'ids': ['GHSA-v6rh-hp5x-86rv'], 'aliases': [], 'max_severity': ''},
        ],
        'vulnerabilities': [{
            'id': 'GHSA-xpfp-f569-q3p2', 'summary': 'SQL injection in QuerySet.order_by', 'details': 'Unsanitised input.',
            'affected': [{'package': {'name': 'django'}, 'ranges': [{'events': [{'introduced': '3.2'}, {'fixed': '3.2.5'}]}]}],
        }],
    }],
}]})

LEAKS = json.dumps([{
    'RuleID': 'aws-access-token', 'Description': 'AWS credentials.', 'StartLine': 2, 'File': '/scan/tree/settings.py',
    'Commit': 'a' * 40, 'Secret': 'REDACTED', 'Match': 'REDACTED', 'Fingerprint': 'x',
}])

#: KICS's report, as written from the scanner's working folder: paths relative to it.
KICS = json.dumps({'queries': [
    {
        'query_name': 'Privileged Containers Enabled', 'query_id': 'ae5b6871-7f45-42e0-bb4c-ab300c4d2026', 'severity': 'HIGH',
        'platform': 'DockerCompose', 'category': 'Resource Management', 'query_url': 'https://docs.docker.com/compose/',
        'description': 'Containers should not run privileged.',
        'files': [
            {'file_name': 'tree/infra/docker-compose.yml', 'line': 4, 'search_key': 'services.web.privileged',
             'expected_value': 'Docker compose file to have privileged false', 'actual_value': 'privileged is true'},
            {'file_name': 'tree/web/node_modules/x/docker-compose.yml', 'line': 2, 'search_key': 'services.x.privileged',
             'expected_value': '', 'actual_value': ''},
        ],
    },
    {
        'query_name': 'Missing User Instruction', 'query_id': 'fd54f200-402c-4333-a5a4-36ef6709af2f', 'severity': 'HIGH',
        'platform': 'Dockerfile', 'category': 'Build Process', 'description': 'Set a user.',
        'files': [{'file_name': 'tree/Dockerfile', 'line': 1, 'search_key': 'FROM={{node:22}}', 'expected_value': "A 'USER' instruction", 'actual_value': ''}],
    },
]})
