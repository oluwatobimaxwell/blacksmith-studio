import logging

from django.test import SimpleTestCase

from utils.log_filters import GateTokenFilter


class GateTokenFilterTests(SimpleTestCase):
    def _record(self, msg: str, *args) -> logging.LogRecord:
        return logging.LogRecord('django.request', logging.WARNING, __file__, 1, msg, args, None)

    def test_should_keep_a_git_grant_out_of_the_line(self) -> None:
        record = self._record('Forbidden: %s', '/git-gate/AbCdEf0123456789xyzTOKEN/acme/atlas.git/git-receive-pack')

        GateTokenFilter().filter(record)

        self.assertEqual(record.getMessage(), 'Forbidden: /git-gate/[grant]/acme/atlas.git/git-receive-pack')

    def test_should_leave_other_lines_as_they_were(self) -> None:
        record = self._record('Not Found: %s', '/api/tasks/1/')

        GateTokenFilter().filter(record)

        self.assertEqual((record.msg, record.args), ('Not Found: %s', ('/api/tasks/1/',)))
