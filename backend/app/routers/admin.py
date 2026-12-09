from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..ml.predictor import all_models_info
from ..models import Role, Scan, User
from ..schemas import AdminUserCreate, AdminUserUpdate, StatsOut, UserOut
from ..security import hash_password, require_role

router = APIRouter(prefix="/admin", tags=["Admin"])
admin_only = require_role(Role.admin)


@router.get("/users", response_model=list[UserOut])
def list_users(role: Role | None = None, include_inactive: bool = True,
               _: User = Depends(admin_only), db: Session = Depends(get_db)):
    q = select(User).order_by(User.created_at.desc())
    if role:
        q = q.where(User.role == role)
    if not include_inactive:
        q = q.where(User.is_active.is_(True))
    return db.scalars(q).all()


@router.post("/users", response_model=UserOut, status_code=201)
def create_user(body: AdminUserCreate, _: User = Depends(admin_only), db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "This email is already registered")
    user = User(name=body.name.strip(), email=email, password_hash=hash_password(body.password),
                role=body.role, age=body.age, phone=body.phone, medical_history=body.medical_history)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(user_id: int, body: AdminUserUpdate, admin: User = Depends(admin_only),
                db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    changes = body.model_dump(exclude_unset=True)
    if user.id == admin.id and (changes.get("is_active") is False or changes.get("role", Role.admin) != Role.admin):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't disable or demote yourself")
    for field, value in changes.items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=204)
def deactivate_user(user_id: int, admin: User = Depends(admin_only), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    if user.id == admin.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't delete yourself")
    user.is_active = False
    db.commit()


@router.get("/stats", response_model=StatsOut)
def stats(_: User = Depends(admin_only), db: Session = Depends(get_db)):
    def grouped(col):
        return {str(k): v for k, v in db.execute(select(col, func.count()).group_by(col)).all()}
    return StatsOut(
        users_by_role=grouped(User.role),
        scans_total=db.scalar(select(func.count(Scan.id))) or 0,
        scans_by_status=grouped(Scan.status),
        scans_by_label=grouped(Scan.predicted_label),
        scans_by_type=grouped(Scan.scan_type),
        models=all_models_info(),
    )
