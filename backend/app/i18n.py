from fastapi import Request

SUPPORTED = ("en", "ar")

MESSAGES_AR = {
    "Not authenticated": "يجب تسجيل الدخول أولاً",
    "You don't have permission for this": "ليس لديك صلاحية لهذا الإجراء",
    "This email is already registered": "هذا البريد الإلكتروني مسجّل بالفعل",
    "Wrong email or password": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
    "This account is disabled": "هذا الحساب موقوف",
    "The file is not a valid image": "الملف المرفوع ليس صورة صالحة",
    "Image is too small (min 128×128 px)": "الصورة صغيرة جداً (أقل حجم 128×128 بكسل)",
    "Scan not found": "الفحص غير موجود",
    "User not found": "المستخدم غير موجود",
    "Decision must be confirmed or rejected": "القرار يجب أن يكون تأكيد أو رفض",
    "Unknown diagnosis label": "التشخيص غير معروف",
    "You can't disable or demote yourself": "لا يمكنك إيقاف حسابك أو تغيير صلاحيتك",
    "You can't delete yourself": "لا يمكنك حذف حسابك",
    "Link expired or invalid": "الرابط منتهي أو غير صالح",
    "Invalid input": "البيانات المدخلة غير صحيحة",
}

FIELD_ERRORS_AR = {
    "email": "البريد الإلكتروني غير صحيح",
    "password": "كلمة المرور يجب ألا تقل عن 8 أحرف",
    "name": "الاسم قصير جداً",
    "age": "السن غير صحيح",
}


def get_lang(request: Request) -> str:
    header = request.headers.get("accept-language", "").lower()
    return "ar" if header.startswith("ar") else "en"


def translate(message: str, lang: str) -> str:
    if lang == "ar":
        if message.startswith("Image is larger than"):
            return "حجم الصورة أكبر من المسموح"
        return MESSAGES_AR.get(message, message)
    return message
