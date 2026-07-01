import logging
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.notification import Notification, NotificationStatus, Campaign, CampaignStatus
from app.services.gateways import get_gateway, Message, SendResult

logger = logging.getLogger("pos_erp.notification_service")


async def send_notification(
    notification: Notification,
    db: AsyncSession,
) -> Notification:
    gateway = get_gateway(notification.type.value)
    msg = Message(
        recipient=notification.recipient,
        subject=notification.subject,
        body=notification.message,
        type=notification.type.value,
    )

    try:
        import anyio
        result = await anyio.to_thread.run_sync(gateway.send, msg)
    except Exception as e:
        logger.exception(f"Exception sending {notification.type} to {notification.recipient}")
        result = SendResult(success=False, error_message=str(e))

    if result.success:
        notification.status = NotificationStatus.SENT
        notification.provider_message_id = result.provider_message_id
    else:
        notification.status = NotificationStatus.FAILED
        notification.error_message = result.error_message

    notification.sent_at = None
    db.add(notification)

    return notification


async def send_campaign(
    campaign: Campaign,
    recipients: list,
    db: AsyncSession,
) -> dict:
    sent_count = 0
    failed_count = 0

    for member in recipients:
        recipient = member.phone if campaign.type.value in ("sms", "whatsapp") else getattr(member, "email", None)
        if not recipient:
            continue

        notification = Notification(
            recipient=recipient,
            type=campaign.type,
            subject=campaign.subject,
            message=campaign.message,
        )
        db.add(notification)
        await db.flush()

        await send_notification(notification, db)

        if notification.status == NotificationStatus.SENT:
            sent_count += 1
        else:
            failed_count += 1

    campaign.status = CampaignStatus.SENT
    campaign.sent_at = None
    db.add(campaign)

    return {"sent": sent_count, "failed": failed_count}
