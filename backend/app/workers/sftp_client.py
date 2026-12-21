import fnmatch
import os
import posixpath
import stat

import paramiko

from ..services.report_processor import safe_file_name

TEMP_SUFFIXES = (".part", ".tmp", ".uploading", ".filepart", ".partial")


class SftpError(RuntimeError):
    pass


class SftpClient:
    def __init__(self, settings):
        self.settings = settings
        self._ssh = None
        self.sftp = None

    def __enter__(self):
        s = self.settings
        ssh = paramiko.SSHClient()
        if s.sftp_known_hosts_path:
            if not s.sftp_known_hosts_path.exists():
                raise SftpError(f"SFTP_KNOWN_HOSTS_PATH does not exist: {s.sftp_known_hosts_path}")
            ssh.load_host_keys(str(s.sftp_known_hosts_path))
        else:
            ssh.load_system_host_keys()
        ssh.set_missing_host_key_policy(paramiko.RejectPolicy())
        options = {
            "hostname": s.sftp_host,
            "port": s.sftp_port,
            "username": s.sftp_username,
            "timeout": s.sftp_timeout_seconds,
            "banner_timeout": s.sftp_timeout_seconds,
            "auth_timeout": s.sftp_timeout_seconds,
            "look_for_keys": False,
            "allow_agent": False,
        }
        if s.sftp_private_key_path:
            options["key_filename"] = str(s.sftp_private_key_path)
            if s.sftp_private_key_passphrase:
                options["passphrase"] = s.sftp_private_key_passphrase
        if s.sftp_password:
            options["password"] = s.sftp_password
        try:
            ssh.connect(**options)
        except paramiko.SSHException as exc:
            ssh.close()
            if "known_hosts" in str(exc) or "not found in" in str(exc):
                raise SftpError(
                    f"SFTP host key for {s.sftp_host} is not trusted. Verify the fingerprint with MCX/IT and add it "
                    "to the known_hosts file configured in SFTP_KNOWN_HOSTS_PATH."
                ) from exc
            raise
        except Exception:
            ssh.close()
            raise
        self._ssh = ssh
        self.sftp = ssh.open_sftp()
        self.sftp.get_channel().settimeout(s.sftp_timeout_seconds)
        return self

    def __exit__(self, exc_type, exc, tb):
        for resource in (self.sftp, self._ssh):
            try:
                if resource:
                    resource.close()
            except Exception:
                pass
        return False

    def list_reports(self, subfolders):
        base = self.settings.sftp_remote_dir
        try:
            self.sftp.stat(base)
        except FileNotFoundError:
            raise SftpError(f"SFTP folder {base!r} does not exist. Check SFTP_REMOTE_DIR.")
        reports = []
        for subfolder in subfolders:
            folder = posixpath.join(base, subfolder) if subfolder else base
            try:
                entries = self.sftp.listdir_attr(folder)
            except FileNotFoundError:
                continue
            reports.extend(
                {
                    "name": item.filename,
                    "path": posixpath.join(folder, item.filename),
                    "size": int(item.st_size or 0),
                    "mtime": int(item.st_mtime or 0),
                }
                for item in entries
                if stat.S_ISREG(item.st_mode or 0)
                and fnmatch.fnmatch(item.filename, self.settings.sftp_file_glob)
                and not item.filename.lower().endswith(TEMP_SUFFIXES)
            )
        return reports

    def list_files(self, base, subfolders, patterns):
        """Files matching any pattern in base/<subfolder>; missing subfolders are skipped."""
        found = []
        for subfolder in subfolders:
            folder = posixpath.join(base, subfolder) if subfolder else base
            try:
                entries = self.sftp.listdir_attr(folder)
            except FileNotFoundError:
                continue
            found.extend(
                {"name": item.filename, "path": posixpath.join(folder, item.filename), "size": int(item.st_size or 0),
                 "mtime": int(item.st_mtime or 0)}
                for item in entries
                if stat.S_ISREG(item.st_mode or 0) and not item.filename.lower().endswith(TEMP_SUFFIXES)
                and any(fnmatch.fnmatch(item.filename, pattern) for pattern in patterns)
            )
        return found

    def stat(self, path):
        attrs = self.sftp.stat(path)
        return {"size": int(attrs.st_size or 0), "mtime": int(attrs.st_mtime or 0)}

    def download(self, path, folder, expected_size):
        name = posixpath.basename(path)
        folder.mkdir(parents=True, exist_ok=True)
        local = folder / safe_file_name(name)
        partial = local.with_name(local.name + ".part")
        try:
            self.sftp.get(path, str(partial))
            actual = partial.stat().st_size
            if actual != expected_size:
                raise SftpError(f"Downloaded {actual} bytes for {name}, expected {expected_size}")
            os.replace(partial, local)
        finally:
            if partial.exists():
                partial.unlink()
        return local
