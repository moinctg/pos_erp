import json
import logging
from datetime import datetime, timezone
from typing import Dict, Set

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession



from app.core.security import decode_token
from app.models.notification import Notification, NotificationType


logger = logging.getLogger("pos_erp.ws")
router = APIRouter()

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Set[WebSocket]] = {}
        self.user_tokens: Dict[str, str] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)

    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_to_user(self, user_id: str, message: dict):
        if user_id in self.active_connections:
            dead = set()
            for ws in self.active_connections[user_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead.add(ws)
            for ws in dead:
                self.active_connections[user_id].discard(ws)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def broadcast(self, message: dict):
        for user_id in list(self.active_connections.keys()):
            await self.send_to_user(user_id, message)


manager = ConnectionManager()


@router.websocket("/ws/notifications")
async def notification_websocket(websocket: WebSocket):
    await websocket.accept()

    user_id = None
    try:
        data = await websocket.receive_text()
        msg = json.loads(data)
        if msg.get("type") == "auth":
            token = msg.get("token", "")
            payload = decode_token(token)
            if not payload:
                await websocket.send_json({"type": "error", "message": "Invalid token"})
                await websocket.close(code=4001)
                return
            user_id = payload.get("sub")
            if not user_id:
                await websocket.send_json({"type": "error", "message": "Invalid user"})
                await websocket.close(code=4001)
                return
        else:
            await websocket.send_json({"type": "error", "message": "Auth required"})
            await websocket.close(code=4001)
            return

        await manager.connect(websocket, user_id)

        await manager.send_to_user(user_id, {
            "type": "connected",
            "message": "Real-time notifications active",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })

        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)
            if msg.get("type") == "ping":
                await manager.send_to_user(user_id, {"type": "pong"})

    except WebSocketDisconnect:
        if user_id:
            manager.disconnect(websocket, user_id)
            logger.info(f"WebSocket disconnected for user {user_id}")
    except Exception as e:
        if user_id:
            manager.disconnect(websocket, user_id)
            logger.error(f"WebSocket error for user {user_id}: {e}")


async def notify_user(db: AsyncSession, user_id: str, notification_type: str, title: str, message: str, data: dict | None = None):
    notif = Notification(
        recipient=user_id,
        type=NotificationType(notification_type),
        subject=title,
        message=message,
        is_read=False,
    )
    db.add(notif)
    await db.flush()

    await manager.send_to_user(user_id, {
        "type": "notification",
        "id": str(notif.id),
        "notification_type": notification_type,
        "title": title,
        "message": message,
        "data": data or {},
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })


async def notify_all(db: AsyncSession, notification_type: str, title: str, message: str, data: dict | None = None):
    notif = Notification(
        recipient="*",
        type=NotificationType(notification_type),
        subject=title,
        message=message,
        is_read=False,
    )
    db.add(notif)
    await db.flush()

    await manager.broadcast({
        "type": "notification",
        "id": str(notif.id),
        "notification_type": notification_type,
        "title": title,
        "message": message,
        "data": data or {},
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })


@router.get("/ws/status")
async def ws_status():
    return {
        "active_users": len(manager.active_connections),
        "total_connections": sum(len(conns) for conns in manager.active_connections.values()),
    }
