import io
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..i18n import get_lang
from ..ml.predictor import get_predictor, make_overlay
from ..models import Role, Scan, User
from ..schemas import ScanOut
from ..security import get_current_user, require_role
from ..serializers import scan_to_out

router = APIRouter(prefix="/scans", tags=["Patient scans"])


def read_image(raw: bytes) -> Image.Image:
    if len(raw) > settings.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            f"Image is larger than {settings.MAX_UPLOAD_MB} MB")
    try:
        img = Image.open(io.BytesIO(raw))
        img.load()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The file is not a valid image")
    if min(img.size) < 128:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Image is too small (min 128×128 px)")
    img = img.convert("RGB")
    img.thumbnail((1024, 1024))
    return img


@router.post("", response_model=ScanOut, status_code=201)
async def create_scan(
    image: UploadFile = File(..., description="Fundus (retina) photo"),
    scan_type: str = Form("fundus", pattern="^(fundus|external)$"),
    eye: str = Form("unknown", pattern="^(left|right|unknown)$"),
    notes: str | None = Form(None, max_length=2000),
    user: User = Depends(require_role(Role.patient)),
    db: Session = Depends(get_db),
    lang: str = Depends(get_lang),
):
    img = read_image(await image.read())
    result = get_predictor(scan_type).predict(img)

    image_name = f"{uuid.uuid4().hex}.jpg"
    heatmap_name = f"{uuid.uuid4().hex}.jpg"
    img.save(settings.MEDIA_DIR / image_name, "JPEG", quality=92)
    make_overlay(img, result.heatmap).save(settings.MEDIA_DIR / heatmap_name, "JPEG", quality=90)

    scan = Scan(patient_id=user.id, scan_type=scan_type, eye=eye, image_file=image_name, heatmap_file=heatmap_name,
                predicted_label=result.label, confidence=round(result.confidence, 4),
                probabilities=result.probabilities, model_version=result.model_version,
                patient_notes=notes)
    db.add(scan)
    db.commit()
    db.refresh(scan)
    return scan_to_out(scan, lang=lang)


@router.get("/mine", response_model=list[ScanOut])
def my_scans(user: User = Depends(require_role(Role.patient)), db: Session = Depends(get_db),
             lang: str = Depends(get_lang)):
    rows = db.scalars(select(Scan).where(Scan.patient_id == user.id)
                      .order_by(Scan.created_at.desc())).all()
    return [scan_to_out(s, lang=lang) for s in rows]


@router.get("/{scan_id}", response_model=ScanOut)
def get_scan(scan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db),
             lang: str = Depends(get_lang)):
    scan = db.get(Scan, scan_id)
    if not scan or (user.role == Role.patient and scan.patient_id != user.id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Scan not found")
    return scan_to_out(scan, lang=lang)


@router.delete("/{scan_id}", status_code=204)
def delete_scan(scan_id: int, user: User = Depends(require_role(Role.patient)),
                db: Session = Depends(get_db)):
    scan = db.get(Scan, scan_id)
    if not scan or scan.patient_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Scan not found")
    for name in (scan.image_file, scan.heatmap_file):
        if name:
            (settings.MEDIA_DIR / name).unlink(missing_ok=True)
    db.delete(scan)
    db.commit()
