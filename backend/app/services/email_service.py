import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText


def send_reset_email(to_email: str, token: str) -> bool:
    """Envía un correo con el enlace para restablecer la contraseña."""
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_from = os.getenv("SMTP_FROM")
    smtp_user = os.getenv("SMTP_USERNAME")
    smtp_pass = os.getenv("SMTP_PASSWORD")
    smtp_tls = os.getenv("SMTP_TLS", "true").lower() == "true"

    if not all([smtp_host, smtp_from, smtp_user, smtp_pass]):
        return False

    reset_url = f"http://localhost:3000/reset-password?token={token}"

    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Recuperación de contraseña - TicketWise AI"
    msg["From"] = smtp_from
    msg["To"] = to_email

    text = f"Usa este enlace para restablecer tu contraseña: {reset_url}\n\nEl enlace expira en 1 hora."
    html = f"""
    <h2>Recuperación de contraseña</h2>
    <p>Usa el siguiente enlace para restablecer tu contraseña:</p>
    <p><a href="{reset_url}">{reset_url}</a></p>
    <p>El enlace expira en 1 hora.</p>
    """

    msg.attach(MIMEText(text, "plain"))
    msg.attach(MIMEText(html, "html"))

    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            if smtp_tls:
                server.starttls()
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_from, to_email, msg.as_string())
        return True
    except Exception:
        return False
