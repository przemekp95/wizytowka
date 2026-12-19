import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('impact', Path(__file__).with_name('ci-impact.py'))
impact = importlib.util.module_from_spec(spec)
spec.loader.exec_module(impact)


class ReleaseImages(unittest.TestCase):
    def test_selects_only_changed_context_and_fails_closed_for_shared_or_uncertain_inputs(self):
        for paths, expected in [
            (['backend/src/main.ts'], ['backend']),
            (['frontend/page.tsx', 'docs/adr/1.md'], ['frontend']),
            (['frontend/app/page.tsx', 'backend/service.ts'], ['backend', 'frontend']),
            (['README.md', 'docs/adr/0001.md'], []),
            (['pnpm-lock.yaml'], ['backend', 'frontend']),
            (['frontend/package.json'], ['backend', 'frontend']),
            (['.github/workflows/ci.yml'], ['backend', 'frontend']),
            (['unknown'], ['backend', 'frontend']),
            (None, ['backend', 'frontend']),
        ]:
            with self.subTest(paths=paths):
                self.assertEqual(impact.release_images(paths, True), expected)
        for changes in (['README.md'], ['frontend/page.tsx']):
            self.assertEqual(impact.release_images(changes, False), ['backend', 'frontend'])

    def test_only_a_successful_push_of_the_exact_base_is_accepted(self):
        with patch.dict(impact.os.environ, {
            'GITHUB_EVENT_NAME': 'push', 'BASE_SHA': '1'*40, 'GITHUB_REPOSITORY': 'owner/site',
            'GITHUB_REF': 'refs/heads/main',
        }), patch.object(impact.subprocess, 'check_output') as gh:
            gh.return_value = 'true\n'
            self.assertTrue(impact.previous_push_verified())
            self.assertIn('head_sha=' + '1'*40, gh.call_args.args[0][2])
            gh.return_value = 'false\n'
            self.assertFalse(impact.previous_push_verified())
            gh.side_effect = TimeoutError()
            self.assertFalse(impact.previous_push_verified())


if __name__ == "__main__":
    unittest.main()
