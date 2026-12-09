from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..i18n import get_lang
from ..ml.predictor import get_predictor
from ..models import Role, Scan, ScanStatus, User
from ..schemas import ReviewIn, ScanDetailForDoctor, ScanOut
from ..security import require_role
from ..serializers import scan_to_out

router = APIRouter(prefix="/doctor", tags=["Doctor"])
doctor_only = require_role(Role.doctor)


@router.get("/scans", response_model=list[ScanOut])
def list_scans(status_: ScanStatus | None = Query(ScanStatus.pending, alias="status"),
               mine: bool = False, doctor: User = Depends(doctor_only),
               db: Session = Depends(get_db), lang: str = Depends(get_lang)):
    q = select(Scan)
    if status_:
        q = q.where(Scan.status == status_)
    if mine:
        q = q.where(Scan.doctor_id == doctor.id)
    order = Scan.created_at.asc() if status_ == ScanStatus.pending else Scan.created_at.desc()
    return [scan_to_out(s, lang=lang) for s in db.scalars(q.order_by(order)).all()]


@router.get("/scans/{scan_id}", response_model=ScanDetailForDoctor)
def scan_detail(scan_id: int, doctor: User = Depends(doctor_only), db: Session = Depends(get_db),
                lang: str = Depends(get_lang)):
    scan = db.get(Scan, scan_id)
    if not scan:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Scan not found")
    return scan_to_out(scan, for_doctor=True, lang=lang)


@router.post("/scans/{scan_id}/review", response_model=ScanDetailForDoctor)
def review_scan(scan_id: int, body: ReviewIn, doctor: User = Depends(doctor_only),
                db: Session = Depends(get_db), lang: str = Depends(get_lang)):
    scan = db.get(Scan, scan_id)
    if not scan:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Scan not found")
    if body.decision == ScanStatus.pending:
        raise HTTPException(422, "Decision must be confirmed or rejected")
    if body.final_label and body.final_label not in get_predictor(scan.scan_type).class_names:
        raise HTTPException(422, "Unknown diagnosis label")

    scan.status = body.decision
    scan.final_label = body.final_label or (scan.predicted_label
                                            if body.decision == ScanStatus.confirmed else None)
    scan.doctor_notes = body.notes
    scan.doctor_id = doctor.id
    scan.reviewed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(scan)
    return scan_to_out(scan, for_doctor=True, lang=lang)
