"""Coleta somente arquivos finalizados da VPS. Nunca grava uma cópia aberta durante a coleta."""
import argparse
import hashlib
import os
from pathlib import Path
import re
import secrets
import subprocess
import tempfile

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

MAGIC = b"HELPVITAE\x01"
CHUNK = 1024 * 1024
REMOTE = "/var/backups/helpclinic"
VALID = re.compile(r"(?:\d{4}-\d{2}-\d{2}|pre-deploy-pr\d+-\d{8}-\d{4,6})\.tar\.gz")
SSH = ["ssh", "-T", "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes",
       "-o", "ConnectTimeout=15", "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=3"]


def decrypt(source, key, output=None):
    """Autentica o arquivo inteiro antes de liberar o resultado ao operador."""
    digest = hashlib.sha256()
    with source.open("rb") as f:
        header = f.read(len(MAGIC) + 12)
        if not header.startswith(MAGIC) or len(header) != len(MAGIC) + 12:
            raise ValueError("Cabeçalho inválido")
        remaining = f.seek(0, 2) - len(header) - 16
        if remaining <= 0:
            raise ValueError("Arquivo incompleto")
        f.seek(-16, 2)
        ctx = Cipher(algorithms.AES(key), modes.GCM(header[-12:], f.read(16))).decryptor()
        ctx.authenticate_additional_data(header)
        f.seek(len(header))
        while remaining:
            block = f.read(min(CHUNK, remaining))
            if not block:
                raise ValueError("Arquivo truncado")
            remaining -= len(block)
            data = ctx.update(block)
            digest.update(data)
            if output:
                output.write(data)
        ctx.finalize()
    return digest.hexdigest()


def publish(dest, writer):
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False, suffix=".part") as f:
        tmp = Path(f.name)
        try:
            writer(f)
            f.flush()
            os.fsync(f.fileno())
            f.close()
            if os.name == "nt":
                os.rename(tmp, dest)  # No Windows falha quando o destino existe.
            else:
                os.link(tmp, dest)
        finally:
            f.close()
            tmp.unlink(missing_ok=True)


def copy_archive(source, dest, key, expected, finish):
    def encrypt(f):
        nonce = secrets.token_bytes(12)
        header = MAGIC + nonce
        ctx = Cipher(algorithms.AES(key), modes.GCM(nonce)).encryptor()
        ctx.authenticate_additional_data(header)
        f.write(header)
        while block := source.read(CHUNK):
            f.write(ctx.update(block))
        finish()
        f.write(ctx.finalize() + ctx.tag)
        f.flush()
        if decrypt(Path(f.name), key) != expected:
            raise ValueError("SHA-256 diferente da origem")

    publish(dest, encrypt)


def pull(host, directory, name):
    if not re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.@-]*", host):
        raise ValueError("Host inválido")
    ssh = SSH + [host]
    if not name:
        listing = subprocess.check_output([*ssh, f"ls -1 {REMOTE}"], text=True)
        name = max((n for n in listing.splitlines() if VALID.fullmatch(n) and n[0].isdigit()), default="")
    if not VALID.fullmatch(name):
        raise ValueError("Backup finalizado não encontrado")
    path = f"{REMOTE}/{name}"
    expected = subprocess.check_output([*ssh, f"sha256sum {path}"], text=True).split()[0]
    if not re.fullmatch("[a-f0-9]{64}", expected):
        raise ValueError("Hash remoto inválido")
    dest = directory / (name + ".hvb")
    key = load_key()
    if not dest.exists():
        with subprocess.Popen([*ssh, f"cat {path}"], stdout=subprocess.PIPE) as proc:
            def finish():
                if proc.wait() != 0:
                    raise RuntimeError("Transferência interrompida")
            try:
                copy_archive(proc.stdout, dest, key, expected, finish)
            finally:
                proc.stdout.close()
    if decrypt(dest, key) != expected:
        raise ValueError("Já existe uma cópia diferente. Destino preservado.")
    print("Cópia autenticada", dest.name, expected)


def load_key():
    value = os.environ.get("HELPVITAE_BACKUP_KEY", "")
    if not value:
        vault = Path.home() / ".claude" / ".env"
        for line in vault.read_text(encoding="utf-8-sig").splitlines():
            if line.startswith("HELPVITAE_BACKUP_KEY="):
                value = line.split("=", 1)[1].strip().strip("'\"")
                break
    if not re.fullmatch("[0-9a-fA-F]{64}", value):
        raise ValueError("Configure HELPVITAE_BACKUP_KEY no cofre local")
    return bytes.fromhex(value)


def restore(source, dest, key):
    expected = decrypt(source, key)

    def write(f):
        if decrypt(source, key, f) != expected:
            raise ValueError("A origem mudou durante a restauração")

    publish(dest, write)
    print("Cópia restaurada", expected)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    modes_cli = parser.add_subparsers(dest="command", required=True)
    collect = modes_cli.add_parser("pull")
    collect.add_argument("host")
    collect.add_argument("directory", type=Path)
    collect.add_argument("--name")
    recover = modes_cli.add_parser("restore")
    recover.add_argument("source", type=Path)
    recover.add_argument("dest", type=Path)
    check = modes_cli.add_parser("verify")
    check.add_argument("source", type=Path)
    args = parser.parse_args()
    if args.command == "pull":
        pull(args.host, args.directory, args.name)
    elif args.command == "restore":
        restore(args.source, args.dest, load_key())
    else:
        print("Cópia autenticada", decrypt(args.source, load_key()))
