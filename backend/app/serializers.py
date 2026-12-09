from .disease_info import disclaimer, info_for
from .models import Scan
from .schemas import PersonBrief, ScanDetailForDoctor, ScanOut
from .security import signed_media_url


def scan_to_out(scan: Scan, for_doctor: bool = False, lang: str = "en") -> ScanOut:
    label_for_info = scan.final_label or scan.predicted_label
    data = dict(
        id=scan.id,
        scan_type=scan.scan_type,
        eye=scan.eye,
        image_url=signed_media_url(scan.image_file),
        heatmap_url=signed_media_url(scan.heatmap_file),
        predicted_label=scan.predicted_label,
        confidence=scan.confidence,
        probabilities=scan.probabilities,
        model_version=scan.model_version,
        is_demo=scan.model_version == "demo",
        status=scan.status,
        final_label=scan.final_label,
        doctor_notes=scan.doctor_notes,
        patient_notes=scan.patient_notes,
        reviewed_at=scan.reviewed_at,
        created_at=scan.created_at,
        patient=PersonBrief.model_validate(scan.patient),
        doctor=PersonBrief.model_validate(scan.doctor) if scan.doctor else None,
        info=info_for(label_for_info, lang),
        disclaimer=disclaimer(lang),
    )
    if for_doctor:
        return ScanDetailForDoctor(**data, patient_medical_history=scan.patient.medical_history)
    return ScanOut(**data)
