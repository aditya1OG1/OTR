import smtplib
from email.message import EmailMessage
from email.utils import formatdate, make_msgid

from ..core.tls import create_ssl_context
from .errors import DeliveryError


class EmailSender:
    def __init__(self, settings):
        self.settings = settings

    def _connect(self):
        s = self.settings
        context = create_ssl_context()
        if s.smtp_security == "ssl":
            return smtplib.SMTP_SSL(s.smtp_host, s.smtp_port, timeout=s.smtp_timeout_seconds, context=context)
        client = smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=s.smtp_timeout_seconds)
        client.ehlo()
        if s.smtp_security == "starttls":
            client.starttls(context=context)
            client.ehlo()
        return client

    def send(self, recipients, subject, body):
        recipients = [r for r in recipients if r]
        if not recipients:
            raise DeliveryError("No email recipients", permanent=True)
        if not self.settings.email_configured:
            raise DeliveryError("SMTP_HOST and EMAIL_FROM must be configured", permanent=True)
        message = EmailMessage()
        message["From"] = self.settings.email_from
        message["To"] = ", ".join(recipients)
        message["Subject"] = subject
        message["Date"] = formatdate(localtime=True)
        message["Message-ID"] = make_msgid(domain=self.settings.email_from.split("@")[-1] or None)
        message.set_content(body)
        try:
            with self._connect() as client:
                if self.settings.smtp_username:
                    client.login(self.settings.smtp_username, self.settings.smtp_password)
                refused = client.send_message(message, to_addrs=recipients)
        except smtplib.SMTPRecipientsRefused as exc:
            raise DeliveryError(f"All recipients refused: {', '.join(exc.recipients)}", permanent=True) from exc
        except smtplib.SMTPAuthenticationError as exc:
            raise DeliveryError(f"SMTP authentication failed ({exc.smtp_code})") from exc
        except (smtplib.SMTPException, OSError) as exc:
            raise DeliveryError(f"SMTP error: {exc}") from exc
        return {"refused": sorted(refused or {})}
