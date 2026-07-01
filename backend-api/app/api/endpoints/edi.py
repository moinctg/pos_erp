import logging
import re
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.edi import EDIDocument, EDIDocumentType, EDIDocumentStatus
from app.models.user import User

logger = logging.getLogger("pos_erp.edi")
router = APIRouter(prefix="/edi", tags=["EDI"])


class EDIParseResponse(BaseModel):
    id: str
    document_type: str
    status: str
    segments: list
    summary: dict


@router.post("/parse", response_model=EDIParseResponse)
async def parse_edi(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    raw = (await file.read()).decode("utf-8", errors="replace")
    doc_type = _detect_document_type(raw)
    segments = _parse_segments(raw)
    parsed = _extract_data(doc_type, segments)
    summary = _summarize(doc_type, parsed)

    doc = EDIDocument(
        document_type=doc_type,
        raw_content=raw,
        status=EDIDocumentStatus.PARSED,
        parsed_data={"segments": segments, "parsed": parsed, "summary": summary},
    )
    db.add(doc)
    await db.flush()
    await db.refresh(doc)

    return EDIParseResponse(
        id=str(doc.id),
        document_type=doc_type.value,
        status=doc.status.value,
        segments=segments,
        summary=summary,
    )


@router.get("/documents")
async def list_documents(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(EDIDocument).order_by(desc(EDIDocument.created_at)).limit(50)
    )
    return [
        {
            "id": str(d.id),
            "document_type": d.document_type.value,
            "status": d.status.value,
            "sender": d.sender_id,
            "created_at": str(d.created_at),
        }
        for d in result.scalars().all()
    ]


def _detect_document_type(raw: str) -> EDIDocumentType:
    if "ST*850" in raw or "BEG*00" in raw:
        return EDIDocumentType.PO_850
    if "ST*810" in raw or "BIG" in raw:
        return EDIDocumentType.INVOICE_810
    if "ST*856" in raw or "BSN" in raw:
        return EDIDocumentType.ASN_856
    return EDIDocumentType.PO_850  # default


def _parse_segments(raw: str) -> list:
    segments = []
    for line in raw.strip().split("\n"):
        line = line.strip()
        if not line:
            continue
        parts = line.split("*")
        segments.append({
            "tag": parts[0],
            "elements": parts[1:] if len(parts) > 1 else [],
            "raw": line,
        })
    return segments


def _extract_data(doc_type: EDIDocumentType, segments: list) -> dict:
    data = {}
    for seg in segments:
        tag = seg["tag"]
        elems = seg["elements"]
        if tag == "BEG" and len(elems) >= 3:
            data["purchase_order"] = elems[2]
            data["order_date"] = elems[4] if len(elems) > 4 else None
        elif tag == "BIG" and len(elems) >= 2:
            data["invoice_number"] = elems[1]
            data["invoice_date"] = elems[0] if len(elems) > 0 else None
        elif tag == "BSN" and len(elems) >= 2:
            data["shipment_id"] = elems[1]
            data["ship_date"] = elems[0] if len(elems) > 0 else None
        elif tag == "N1" and len(elems) >= 2:
            data["{}_name".format(elems[0].strip())] = elems[1].strip()
        elif tag == "PO1" and len(elems) >= 3:
            items = data.setdefault("items", [])
            items.append({
                "line": elems[0],
                "qty": elems[1],
                "uom": elems[2],
                "price": elems[3] if len(elems) > 3 else None,
            })
        elif tag == "IT1" and len(elems) >= 3:
            items = data.setdefault("items", [])
            items.append({
                "line": elems[0],
                "qty": elems[1],
                "uom": elems[2],
            })
        elif tag == "TDS" and len(elems) >= 1:
            data["total_amount"] = elems[0]
        elif tag == "CTT" and len(elems) >= 1:
            data["total_lines"] = elems[0]
    return data


def _summarize(doc_type: EDIDocumentType, data: dict) -> dict:
    summary = {"document_type": doc_type.value}
    if doc_type == EDIDocumentType.PO_850:
        summary["purchase_order"] = data.get("purchase_order")
        summary["vendor"] = data.get("VN_name") or data.get("SU_name")
        summary["items_count"] = len(data.get("items", []))
        summary["total_lines"] = data.get("total_lines")
    elif doc_type == EDIDocumentType.INVOICE_810:
        summary["invoice_number"] = data.get("invoice_number")
        summary["customer"] = data.get("BY_name") or data.get("ST_name")
        summary["items_count"] = len(data.get("items", []))
        summary["total_amount"] = data.get("total_amount")
    elif doc_type == EDIDocumentType.ASN_856:
        summary["shipment_id"] = data.get("shipment_id")
        summary["ship_to"] = data.get("ST_name")
        summary["items_count"] = len(data.get("items", []))
    return summary
