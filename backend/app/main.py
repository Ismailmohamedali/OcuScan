import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from sqlalchemy import select

from .config import settings
from .database import Base, SessionLocal, engine, upgrade_schema
from .i18n import FIELD_ERRORS_AR, get_lang, translate
from .ml.predictor import TASKS, all_models_info, get_predictor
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
    upgrade_schema()
    create_first_admin()
    for task in TASKS:
        get_predictor(task)
    yield


app = FastAPI(title="OcuScan API", version="1.0.0", lifespan=lifespan,
              description="AI-assisted ocular disease screening from fundus images.")

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.exception_handler(StarletteHTTPException)
async def http_error(request: Request, exc: StarletteHTTPException):
    detail = translate(exc.detail, get_lang(request)) if isinstance(exc.detail, str) else exc.detail
    return JSONResponse({"detail": detail}, status_code=exc.status_code, headers=getattr(exc, "headers", None))


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    if get_lang(request) == "ar":
        messages = []
        for err in errors:
            field = str(err.get("loc", [""])[-1])
            messages.append({"loc": err.get("loc"), "msg": FIELD_ERRORS_AR.get(field, translate("Invalid input", "ar"))})
        return JSONResponse({"detail": messages}, status_code=422)
    return JSONResponse({"detail": [{"loc": e.get("loc"), "msg": e.get("msg")} for e in errors]}, status_code=422)


app.include_router(auth.router)
app.include_router(scans.router)
app.include_router(doctor.router)
app.include_router(admin.router)


@app.get("/", tags=["System"])
def health():
    return {"status": "ok", "model": get_predictor("fundus").info(), "models": all_models_info()}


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
