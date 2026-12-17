from hashlib import sha256
from io import BytesIO
from pathlib import Path
import secrets
import sqlite3
import tarfile
import tempfile
import unittest
from unittest.mock import patch, MagicMock
from cryptography.exceptions import InvalidTag
from backup import copy_archive, decrypt, restore, pull, CHUNK


class BackupTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.dest = self.folder / "test.hvb"
        self.key = secrets.token_bytes(32)
        self.data = b"exemplo ficticio" + secrets.token_bytes(CHUNK + 3)
        self.hash = sha256(self.data).hexdigest()

    def collect(self, finish=lambda: None):
        copy_archive(BytesIO(self.data), self.dest, self.key, self.hash, finish)

    def test_round_trip(self):
        self.collect()
        self.assertNotIn(self.data[:16], self.dest.read_bytes())
        restored = self.folder / "restore.tar.gz"
        restore(self.dest, restored, self.key)
        self.assertEqual(restored.read_bytes(), self.data)

    def test_does_not_replace(self):
        self.dest.write_bytes(b"anterior")
        with self.assertRaises(FileExistsError):
            self.collect()
        self.assertEqual(self.dest.read_bytes(), b"anterior")

    def test_wrong_key_or_modified(self):
        self.collect()
        with self.assertRaises(InvalidTag):
            decrypt(self.dest, secrets.token_bytes(32))
        data = bytearray(self.dest.read_bytes())
        data[50] ^= 1
        self.dest.write_bytes(data)
        with self.assertRaises(InvalidTag):
            restore(self.dest, self.folder / "saida", self.key)
        self.assertFalse((self.folder / "saida").exists())

    def test_interrupted(self):
        def interrupted():
            raise RuntimeError()
        with self.assertRaises(RuntimeError):
            self.collect(interrupted)
        self.assertFalse(list(self.folder.iterdir()))

    def test_bad_hash(self):
        self.hash = "0" * 64
        with self.assertRaises(ValueError):
            self.collect()
        self.assertFalse(list(self.folder.iterdir()))

    def test_restore_sqlite(self):
        source = self.folder / "fixture.sqlite"
        db = sqlite3.connect(source)
        try:
            db.execute("CREATE TABLE clinics (id INTEGER PRIMARY KEY)")
            db.execute("INSERT INTO clinics VALUES (1)")
            db.commit()
        finally:
            db.close()
        archive = BytesIO()
        with tarfile.open(fileobj=archive, mode="w:gz") as tar:
            tar.add(source, arcname="data/pulso.sqlite")
        self.data = archive.getvalue()
        self.hash = sha256(self.data).hexdigest()
        self.collect()
        restored = self.folder / "recovered.tar.gz"
        restore(self.dest, restored, self.key)
        db = sqlite3.connect(":memory:")
        try:
            with tarfile.open(restored) as tar:
                db.deserialize(tar.extractfile("data/pulso.sqlite").read())
            self.assertEqual(db.execute("PRAGMA integrity_check").fetchone(), ("ok",))
            self.assertEqual(db.execute("SELECT count(*) FROM clinics").fetchone(), (1,))
        finally:
            db.close()

    @patch("backup.load_key")
    @patch("backup.subprocess.check_output")
    @patch("backup.subprocess.Popen")
    def test_daily_pull_and_repeat(self, pipe, output, key):
        key.return_value = self.key
        listing = "2026-12-13.tar.gz\n2026-12-14.tar.gz\n2026-12-15.tar.gz.part\n"
        output.side_effect = [listing, self.hash, listing, self.hash]
        process = MagicMock(stdout=BytesIO(self.data))
        process.wait.return_value = 0
        pipe.return_value.__enter__.return_value = process
        pull("servidor-teste", self.folder, None)
        pull("servidor-teste", self.folder, None)
        self.assertEqual(pipe.call_count, 1)
        self.assertEqual(decrypt(self.folder / "2026-12-14.tar.gz.hvb", self.key), self.hash)


if __name__ == "__main__":
    unittest.main()
