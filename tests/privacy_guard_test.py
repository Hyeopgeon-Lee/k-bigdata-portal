import importlib.util
import pathlib
import unittest
spec=importlib.util.spec_from_file_location('privacy_guard',pathlib.Path(__file__).resolve().parents[1]/'scripts/privacy_guard.py')
guard=importlib.util.module_from_spec(spec);spec.loader.exec_module(guard)

class PrivacyGuardTests(unittest.TestCase):
    def test_real_domain_rejected(self):
        email='sample-person'+'@'+'mail'+'.org'
        self.assertEqual([x[0] for x in guard.issues('js/a.js',email)],['email'])
    def test_reserved_fixture(self):
        self.assertFalse(list(guard.issues('tests/a.mjs','fixture@example.test')))
    def test_school_domain_only_synthetic_fixture(self):
        addr='privacy-fixture-person'+'@'+'kopo'+'.ac.kr'
        self.assertTrue(list(guard.issues('js/a.js',addr)))
        self.assertFalse(list(guard.issues('tests/a.mjs',addr)))
    def test_secret_without_storing_value(self):
        value='sb_'+'secret_'+'A'*24
        self.assertTrue(any(x[0]=='secret' for x in guard.issues('config.js',value)))
    def test_student_id_rejected(self):
        self.assertTrue(any(x[0]=='student-id' for x in guard.issues('data.js','student_no: "'+'9'*10+'"')))
    def test_phone(self):
        self.assertTrue(any(x[0]=='phone' for x in guard.issues('data.js','010-'+'9876-'+'5432')))
    def test_sensitive_paths(self):
        for path in ('.env','backup.db','export.csv','private.pem'):
            self.assertTrue(guard.FORBIDDEN.search(path))
if __name__=='__main__':unittest.main()
