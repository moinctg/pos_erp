import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from abc import ABC, abstractmethod
from dataclasses import dataclass

from app.core.config import settings

logger = logging.getLogger("pos_erp.gateways")


@dataclass
class Message:
    recipient: str
    subject: str | None = None
    body: str = ""
    type: str = "sms"


@dataclass
class SendResult:
    success: bool
    provider_message_id: str | None = None
    error_message: str | None = None


class BaseGateway(ABC):
    @abstractmethod
    def send(self, message: Message) -> SendResult:
        ...


class EmailGateway(BaseGateway):
    def send(self, message: Message) -> SendResult:
        if not settings.SMTP_HOST or not settings.SMTP_USER:
            return SendResult(success=False, error_message="SMTP not configured")

        try:
            msg = MIMEMultipart("alternative")
            msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL or settings.SMTP_USER}>"
            msg["To"] = message.recipient
            msg["Subject"] = message.subject or "No subject"
            msg.attach(MIMEText(message.body, "plain", "utf-8"))

            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT or 587) as server:
                if settings.SMTP_USE_TLS:
                    server.starttls()
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)

            logger.info(f"Email sent to {message.recipient}")
            return SendResult(success=True)

        except Exception as e:
            logger.error(f"Email send failed to {message.recipient}: {e}")
            return SendResult(success=False, error_message=str(e))


class SMSGateway(BaseGateway):
    def send(self, message: Message) -> SendResult:
        if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
            return SendResult(success=False, error_message="Twilio not configured")

        try:
            from twilio.rest import Client
            client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
            twilio_msg = client.messages.create(
                body=message.body,
                from_=settings.TWILIO_SMS_FROM,
                to=message.recipient,
            )
            logger.info(f"SMS sent to {message.recipient}, sid={twilio_msg.sid}")
            return SendResult(success=True, provider_message_id=twilio_msg.sid)

        except Exception as e:
            logger.error(f"SMS send failed to {message.recipient}: {e}")
            return SendResult(success=False, error_message=str(e))


class WhatsAppGateway(BaseGateway):
    def send(self, message: Message) -> SendResult:
        if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
            return SendResult(success=False, error_message="Twilio not configured")
        if not settings.TWILIO_WHATSAPP_FROM:
            return SendResult(success=False, error_message="WhatsApp sender not configured")

        try:
            from twilio.rest import Client
            client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
            twilio_msg = client.messages.create(
                body=message.body,
                from_=f"whatsapp:{settings.TWILIO_WHATSAPP_FROM}",
                to=f"whatsapp:{message.recipient}",
            )
            logger.info(f"WhatsApp sent to {message.recipient}, sid={twilio_msg.sid}")
            return SendResult(success=True, provider_message_id=twilio_msg.sid)

        except Exception as e:
            logger.error(f"WhatsApp send failed to {message.recipient}: {e}")
            return SendResult(success=False, error_message=str(e))


def get_gateway(channel: str) -> BaseGateway:
    gateways = {
        "email": EmailGateway(),
        "sms": SMSGateway(),
        "whatsapp": WhatsAppGateway(),
    }
    return gateways.get(channel, SMSGateway())
