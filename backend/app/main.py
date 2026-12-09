import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy import select

from .config import settings
from .database import Base, SessionLocal, engine
from .ml.predictor import get_predictor
from .models import Role, User
from .routers import admin, auth, doctor, scans
from .security import hash_password, verify_media_signature

logging.basicConfig(level=logging.INFO)


def create_first_admin():
    with SessionLocal() as db:
        if not db.scalar(select(User).where(User.role == Role.admin)):
            db.add(User(name=settings.ADMIN_NAME, email=settings.ADMIN_EMAIL.lower(),
                        password_hash=hash_password(settings.ADMIN_PASSWORD), role=Role.admin))
            db.commit()
            logging.info("Created first admin: %s", settings.ADMIN_EMAIL)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    create_first_admin()
    get_predictor()
    yield


app = FastAPI(title="OcuScan API", version="1.0.0", lifespan=lifespan,
              description="AI-assisted ocular disease screening from fundus images.")

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

app.include_router(auth.router)
app.include_router(scans.router)
app.include_router(doctor.router)
app.include_router(admin.router)


@app.get("/", tags=["System"])
def health():
    return {"status": "ok", "model": get_predictor().info()}


@app.get("/media/{filename}", include_in_schema=False)
def media(filename: str, exp: int = Query(...), sig: str = Query(...)):
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(404)
    if not verify_media_signature(filename, exp, sig):
        raise HTTPException(403, "Link expired or invalid")
    path = settings.MEDIA_DIR / filename
    if not path.is_file():
        raise HTTPException(404)
    return FileResponse(path, media_type="image/jpeg")
