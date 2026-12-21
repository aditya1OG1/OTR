import fnmatch
import ftplib
import os
import posixpath
import socket
import ssl
from datetime import datetime, timezone

from ..core.tls import create_ssl_context
from ..services.report_processor import safe_file_name
from .sftp_client import TEMP_SUFFIXES

IMPLICIT_TLS_PORT = 990
MISSING_PATH_CODES = ("550", "501")


class FtpsError(RuntimeError):
    pass


class _ImplicitFTPS(ftplib.FTP_TLS):
    def connect(self, host="", port=0, timeout=-999, source_address=None):
        self.host = host
        self.port = port
        if timeout != -999:
            self.timeout = timeout
        raw = socket.create_connection((host, port), self.timeout)
        self.sock = self.context.wrap_socket(raw, server_hostname=host)
        self.af = self.sock.family
        self.file = self.sock.makefile("r", encoding=self.encoding)
        self.welcome = self.getresp()
        return self.welcome


class _SessionReuseMixin:
    def ntransfercmd(self, cmd, rest=None):
        conn, size = ftplib.FTP.ntransfercmd(self, cmd, rest)
        if self._prot_p:
            conn = self.context.wrap_socket(conn, server_hostname=self.host, session=self.sock.session)
        return conn, size


class ImplicitFTPS(_SessionReuseMixin, _ImplicitFTPS):
    pass


class ExplicitFTPS(_SessionReuseMixin, ftplib.FTP_TLS):
    pass


def parse_mlsd_time(value):
    if not value:
        return 0
    try:
        moment = datetime.strptime(value[:14], "%Y%m%d%H%M%S").replace(tzinfo=timezone.utc)
    except ValueError:
        return 0
    return int(moment.timestamp())


class FtpsClient:
    def __init__(self, settings):
        self.settings = settings
        self.ftp = None
        self.home = "/"

    def __enter__(self):
        s = self.settings
        context = create_ssl_context()
        implicit = s.sftp_port == IMPLICIT_TLS_PORT
        ftp = (ImplicitFTPS if implicit else ExplicitFTPS)(context=context, timeout=s.sftp_timeout_seconds)
        try:
            ftp.connect(s.sftp_host, s.sftp_port, s.sftp_timeout_seconds)
            if not implicit:
                ftp.auth()
            ftp.login(s.sftp_username, s.sftp_password)
            ftp.prot_p()
            self.home = ftp.pwd() or "/"
        except ssl.SSLCertVerificationError as exc:
            ftp.close()
            raise FtpsError(f"FTPS certificate for {s.sftp_host} could not be verified: {exc}") from exc
        except ftplib.error_perm as exc:
            ftp.close()
            raise FtpsError(f"FTPS login to {s.sftp_host} failed: {exc}") from exc
        except Exception:
            ftp.close()
            raise
        self.ftp = ftp
        return self

    def __exit__(self, exc_type, exc, tb):
        if self.ftp is not None:
            try:
                self.ftp.quit()
            except Exception:
                self.ftp.close()
        return False

    def _absolute(self, path):
        return path if path.startswith("/") else posixpath.join(self.home, path)

    def _entries(self, folder):
        try:
            return list(self.ftp.mlsd(self._absolute(folder), facts=["type", "size", "modify"]))
        except ftplib.error_perm as exc:
            if str(exc)[:3] in MISSING_PATH_CODES:
                raise FileNotFoundError(folder) from exc
            raise

    def list_reports(self, subfolders):
        base = self.settings.sftp_remote_dir
        try:
            base_entries = self._entries(base)
        except FileNotFoundError:
            raise FtpsError(f"FTPS folder {base!r} does not exist. Check SFTP_REMOTE_DIR.")
        existing_dirs = {name for name, facts in base_entries if facts.get("type") == "dir"}
        reports = []
        for subfolder in subfolders:
            if subfolder and subfolder not in existing_dirs:
                continue
            folder = posixpath.join(base, subfolder) if subfolder else base
            try:
                entries = self._entries(folder)
            except FileNotFoundError:
                continue
            for name, facts in entries:
                if facts.get("type") != "file":
                    continue
                if not fnmatch.fnmatch(name, self.settings.sftp_file_glob) or name.lower().endswith(TEMP_SUFFIXES):
                    continue
                reports.append({
                    "name": name,
                    "path": posixpath.join(folder, name),
                    "size": int(facts.get("size") or 0),
                    "mtime": parse_mlsd_time(facts.get("modify")),
                })
        return reports

    def list_files(self, base, subfolders, patterns):
        """Files matching any pattern in base/<subfolder>; subfolders missing on the server are skipped
        (listing a missing folder fails with an unhelpful error on the MCX server)."""
        try:
            base_entries = self._entries(base)
        except FileNotFoundError:
            raise FtpsError(f"FTPS folder {base!r} does not exist")
        existing_dirs = {name for name, facts in base_entries if facts.get("type") == "dir"}
        found = []
        for subfolder in subfolders:
            if subfolder and subfolder not in existing_dirs:
                continue
            folder = posixpath.join(base, subfolder) if subfolder else base
            entries = base_entries if not subfolder else self._entries(folder)
            for name, facts in entries:
                if facts.get("type") != "file" or name.lower().endswith(TEMP_SUFFIXES):
                    continue
                if any(fnmatch.fnmatch(name, pattern) for pattern in patterns):
                    found.append({"name": name, "path": posixpath.join(folder, name), "size": int(facts.get("size") or 0),
                                  "mtime": parse_mlsd_time(facts.get("modify"))})
        return found

    def stat(self, path):
        folder, name = posixpath.split(path)
        for entry_name, facts in self._entries(folder):
            if entry_name == name:
                return {"size": int(facts.get("size") or 0), "mtime": parse_mlsd_time(facts.get("modify"))}
        raise FileNotFoundError(path)

    def download(self, path, folder, expected_size):
        folder.mkdir(parents=True, exist_ok=True)
        local = folder / safe_file_name(posixpath.basename(path))
        partial = local.with_name(local.name + ".part")
        try:
            with partial.open("wb") as handle:
                self.ftp.retrbinary(f"RETR {self._absolute(path)}", handle.write)
            actual = partial.stat().st_size
            if actual != expected_size:
                raise FtpsError(f"Downloaded {actual} bytes for {path}, expected {expected_size}")
            os.replace(partial, local)
        finally:
            if partial.exists():
                partial.unlink()
        return local


def client_factory_for(settings):
    if settings.transfer_protocol == "ftps":
        return FtpsClient
    from .sftp_client import SftpClient

    return SftpClient
