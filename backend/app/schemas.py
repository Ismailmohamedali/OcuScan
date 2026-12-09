from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from .models import Role, ScanStatus


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    age: int | None = Field(default=None, ge=1, le=120)
    phone: str | None = Field(default=None, max_length=30)
    medical_history: str | None = Field(default=None, max_length=5000)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: EmailStr
    role: Role
    age: int | None
    phone: str | None
    medical_history: str | None
    is_active: bool
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    age: int | None = Field(default=None, ge=1, le=120)
    phone: str | None = Field(default=None, max_length=30)
    medical_history: str | None = Field(default=None, max_length=5000)


class AdminUserCreate(RegisterIn):
    role: Role = Role.doctor


class AdminUserUpdate(ProfileUpdate):
    role: Role | None = None
    is_active: bool | None = None


class DiseaseInfo(BaseModel):
    summary: str
    urgency: str
    recommendation: str
    prevention: list[str]


class PersonBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    age: int | None = None


class ScanOut(BaseModel):
    id: int
    scan_type: str
    eye: str
    image_url: str
    heatmap_url: str | None
    predicted_label: str
    confidence: float
    probabilities: dict[str, float]
    model_version: str
    is_demo: bool
    status: ScanStatus
    final_label: str | None
    doctor_notes: str | None
    patient_notes: str | None
    reviewed_at: datetime | None
    created_at: datetime
    patient: PersonBrief
    doctor: PersonBrief | None
    info: DiseaseInfo
    disclaimer: str


class ScanDetailForDoctor(ScanOut):
    patient_medical_history: str | None


class ReviewIn(BaseModel):
    decision: ScanStatus = Field(description="confirmed or rejected")
    final_label: str | None = Field(default=None, description="doctor's diagnosis if different from AI")
    notes: str | None = Field(default=None, max_length=5000)


class StatsOut(BaseModel):
    users_by_role: dict[str, int]
    scans_total: int
    scans_by_status: dict[str, int]
    scans_by_label: dict[str, int]
    scans_by_type: dict[str, int]
    models: dict
