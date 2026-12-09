import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DevSettings, I18nManager, Platform } from 'react-native';

import { setApiLang } from './api';
import { getItem, setItem } from './storage';

export type Lang = 'en' | 'ar';
const LANG_KEY = 'ocuscan.lang';

const en = {
  appName: 'OcuScan',
  tagline: 'AI-assisted screening for eye diseases',
  email: 'Email',
  password: 'Password',
  logIn: 'Log in',
  newPatient: 'New patient?',
  createAnAccount: 'Create an account',
  serverSettings: 'Server settings',
  enterEmailPassword: 'Enter your email and password.',
  language: 'Language',

  joinTitle: 'Join OcuScan',
  joinSub: 'Patients can sign up here. Doctor accounts are created by the admin.',
  fullName: 'Full name',
  confirmPassword: 'Confirm password',
  passwordHint: 'At least 8 characters',
  ageOptional: 'Age (optional)',
  historyOptional: 'Medical history (optional)',
  historyPlaceholder: 'e.g. Diabetes, high blood pressure…',
  createAccount: 'Create account',
  privacyNote: 'Your data is only visible to you, the reviewing doctors and the system administrator.',
  errName: 'Please enter your full name.',
  errEmail: 'Please enter a valid email.',
  errPasswordLen: 'Password must be at least 8 characters.',
  errPasswordMatch: "Passwords don't match.",

  serverTitle: 'Server',
  serverSub: 'The address of the computer running the OcuScan backend.',
  serverUrl: 'Server URL',
  testSave: 'Test & save',
  reset: 'Reset',
  serverTip: "Tip: on a real phone, use your computer's Wi-Fi IP address (phone and computer must be on the same network). Start the backend with: uvicorn app.main:app --host 0.0.0.0",
  done: 'Done',
  connectedDemo: 'Connected ✓  Model: DEMO mode (no trained model yet)',
  connectedModel: 'Connected ✓  Model: {v}',

  home: 'Home',
  myScans: 'My scans',
  profile: 'Profile',
  reviewQueue: 'Review queue',
  myReviews: 'My reviews',
  account: 'Account',
  dashboard: 'Dashboard',
  users: 'Users',
  newScan: 'New scan',
  scanResult: 'Scan result',
  reviewScan: 'Review scan',
  addUser: 'Add user',
  back: 'Back',

  hello: 'Hello, {name} 👋',
  helloSub: 'Check your eye health in under a minute.',
  newEyeScan: 'New eye scan',
  newEyeScanSub: 'Upload or capture a retina (fundus) photo',
  pendingBanner: "{n} scan(s) waiting for a doctor's review.",
  recentScans: 'Recent scans',
  noScans: 'No scans yet',
  resultsAppear: 'Your results will appear here.',

  fundusTip: "Use a fundus (retina) photo taken by an eye clinic camera. Normal phone selfies of the eye won't work.",
  noImage: 'No image selected',
  camera: 'Camera',
  change: 'Change',
  choosePhoto: 'Choose photo',
  whichEye: 'Which eye?',
  left: 'Left',
  right: 'Right',
  notSure: 'Not sure',
  notesForDoctor: 'Notes for the doctor (optional)',
  notesPlaceholder: 'e.g. blurry vision for 2 weeks',
  analyze: 'Analyze image',
  analyzing: 'Analyzing…',
  cameraPermission: 'Camera permission is needed to take a photo.',

  demoBanner: "DEMO MODE — the trained model isn't installed on the server yet, so this result is not real.",
  diagnosisReviewed: 'Diagnosis (doctor reviewed)',
  aiResult: 'AI screening result',
  aiConfidence: 'AI confidence: {p}',
  rejectedBanner: 'A doctor rejected this scan (for example the image quality was too low). Please read the doctor\'s note and upload a new image.',
  urgencyRoutine: 'Routine follow-up recommended',
  urgencySoon: 'Please see an eye doctor soon',
  doctor: 'Doctor',
  doctorChanged: 'Changed the AI result from “{from}” to “{to}”.',
  noNotes: 'No notes.',
  waitingDoctorBanner: "A doctor will review this result. You'll see their notes here.",
  image: 'Image',
  aiProbabilities: 'AI probabilities',
  advice: 'Advice',
  backHome: 'Back to home',
  heatmapTab: 'AI focus (heatmap)',
  originalTab: 'Original',
  heatmapCaption: "Red areas influenced the AI's decision the most (Grad-CAM).",
  leftEye: 'Left eye',
  rightEye: 'Right eye',
  eye: 'Eye',
  aiShort: 'AI {p}',

  waiting: '{n} waiting',
  queueSub: 'Oldest first. Check the AI result and confirm or correct it.',
  allCaughtUp: 'All caught up!',
  noReviews: 'No reviews yet',
  demoShort: 'DEMO MODE — AI output is simulated.',
  years: '{n} y',
  medicalHistory: 'Medical history',
  notProvided: 'Not provided.',
  patientNote: "Patient's note",
  yourDiagnosis: 'Your diagnosis',
  changingTo: "You're changing the AI result to “{label}”.",
  notesForPatient: 'Notes for the patient',
  notesPatientPlaceholder: 'Findings, advice, follow-up…',
  confirmDiagnosis: 'Confirm diagnosis',
  rejectScan: 'Reject scan (bad image / retake)',
  rejectNeedsNote: 'Please write a note explaining why (the patient will see it).',

  patients: 'Patients',
  doctors: 'Doctors',
  admins: 'Admins',
  scans: 'Scans',
  total: 'Total',
  pending: 'Pending',
  reviewed: 'Reviewed',
  distribution: 'AI results distribution',
  aiModel: 'AI model',
  demoModelBanner: 'Running in DEMO mode. Put ocuscan_model.keras + model_meta.json in backend/models/<type> and restart the server.',
  version: 'Version: {v}',
  metrics: 'Test accuracy {a} · Macro F1 {f} · AUC {auc}',
  addDoctorUser: 'Add doctor / user',
  all: 'All',
  you: '(you)',
  disableAccount: 'Disable account',
  enableAccount: 'Re-enable account',
  disabledNote: "Disabled — can't log in. Medical records are kept.",
  role: 'Role',
  doctorPlaceholder: 'Dr. …',
  tempPassword: 'Temporary password',

  age: 'Age',
  historyLongPlaceholder: 'e.g. Diabetes for 8 years, high blood pressure, previous eye surgery…',
  historyVisible: 'Your doctor sees this when reviewing your scans.',
  saveChanges: 'Save changes',
  saved: 'Saved.',
  session: 'Session',
  logOut: 'Log out',
  savedAccounts: 'Saved accounts on this device',
  tapToContinue: 'Tap to continue',
  needsPassword: 'Enter password to continue',
  sessionExpired: 'Please enter your password to continue.',
  orUseAnother: 'Or log in with another account',
  switchAccount: 'Switch account',
  removeAccount: 'Remove from this device',
  serverLabel: 'Server: {url}',
  restartForDirection: 'Close and reopen the app to switch the layout direction.',

  role_patient: 'Patient',
  role_doctor: 'Doctor',
  role_admin: 'Admin',
  status_pending: 'Waiting for doctor',
  status_confirmed: 'Reviewed by doctor',
  status_rejected: 'Rejected',

  urgencyUrgent: 'Please see an eye doctor as soon as possible',
  scanTypeQuestion: 'What kind of photo?',
  typeExternal: 'Eye photo (phone camera)',
  typeExternalSub: 'Pink eye, uveitis, cataract, drooping eyelid',
  typeFundus: 'Retina photo (eye clinic)',
  typeFundusSub: 'Diabetic retinopathy, glaucoma, AMD and more',
  typeExternalShort: 'Eye photo',
  typeFundusShort: 'Retina photo',
  externalTip: 'Take a clear, close photo of one eye in good light. Look straight at the camera and open the eye wide.',
  'label:Conjunctivitis': 'Conjunctivitis (pink eye)',
  'label:Uveitis': 'Uveitis',
  'label:Eyelid Drooping': 'Drooping eyelid (ptosis)',
  'label:Normal': 'Normal',
  'label:Diabetic Retinopathy': 'Diabetic Retinopathy',
  'label:Glaucoma': 'Glaucoma',
  'label:Cataract': 'Cataract',
  'label:AMD': 'Age-related Macular Degeneration',
  'label:Hypertensive Retinopathy': 'Hypertensive Retinopathy',
  'label:Pathological Myopia': 'Pathological Myopia',
  'label:Other': 'Other abnormalities',
};

export type Key = keyof typeof en;

const ar: Record<Key, string> = {
  appName: 'OcuScan',
  tagline: 'كشف أمراض العيون بالذكاء الاصطناعي',
  email: 'البريد الإلكتروني',
  password: 'كلمة المرور',
  logIn: 'تسجيل الدخول',
  newPatient: 'مريض جديد؟',
  createAnAccount: 'إنشاء حساب',
  serverSettings: 'إعدادات الخادم',
  enterEmailPassword: 'أدخل البريد الإلكتروني وكلمة المرور.',
  language: 'اللغة',

  joinTitle: 'انضم إلى OcuScan',
  joinSub: 'التسجيل هنا للمرضى فقط، وحسابات الأطباء ينشئها مسؤول النظام.',
  fullName: 'الاسم بالكامل',
  confirmPassword: 'تأكيد كلمة المرور',
  passwordHint: '8 أحرف على الأقل',
  ageOptional: 'السن (اختياري)',
  historyOptional: 'التاريخ المرضي (اختياري)',
  historyPlaceholder: 'مثال: سكر، ضغط مرتفع…',
  createAccount: 'إنشاء الحساب',
  privacyNote: 'بياناتك لا يراها إلا أنت والأطباء المراجعون ومسؤول النظام.',
  errName: 'من فضلك اكتب اسمك بالكامل.',
  errEmail: 'من فضلك اكتب بريداً إلكترونياً صحيحاً.',
  errPasswordLen: 'كلمة المرور يجب ألا تقل عن 8 أحرف.',
  errPasswordMatch: 'كلمتا المرور غير متطابقتين.',

  serverTitle: 'الخادم',
  serverSub: 'عنوان الجهاز الذي يعمل عليه خادم OcuScan.',
  serverUrl: 'عنوان الخادم',
  testSave: 'اختبار وحفظ',
  reset: 'استرجاع',
  serverTip: 'على الموبايل استخدم عنوان IP الخاص بالكمبيوتر على شبكة الـ Wi-Fi (لازم يكونا على نفس الشبكة). شغّل الخادم بالأمر: uvicorn app.main:app --host 0.0.0.0',
  done: 'تم',
  connectedDemo: 'تم الاتصال ✓  النموذج: وضع تجريبي (لم يتم تثبيت النموذج المدرَّب بعد)',
  connectedModel: 'تم الاتصال ✓  النموذج: {v}',

  home: 'الرئيسية',
  myScans: 'فحوصاتي',
  profile: 'الملف الشخصي',
  reviewQueue: 'قائمة المراجعة',
  myReviews: 'مراجعاتي',
  account: 'الحساب',
  dashboard: 'لوحة التحكم',
  users: 'المستخدمون',
  newScan: 'فحص جديد',
  scanResult: 'نتيجة الفحص',
  reviewScan: 'مراجعة الفحص',
  addUser: 'إضافة مستخدم',
  back: 'رجوع',

  hello: 'أهلاً، {name} 👋',
  helloSub: 'اطمئن على صحة عينك في أقل من دقيقة.',
  newEyeScan: 'فحص عين جديد',
  newEyeScanSub: 'ارفع أو صوّر صورة قاع العين (الشبكية)',
  pendingBanner: 'عدد {n} فحص في انتظار مراجعة الطبيب.',
  recentScans: 'آخر الفحوصات',
  noScans: 'لا توجد فحوصات بعد',
  resultsAppear: 'نتائجك ستظهر هنا.',

  fundusTip: 'استخدم صورة قاع العين (الشبكية) المأخوذة بكاميرا عيادة العيون. الصور العادية للعين من الموبايل لن تنفع.',
  noImage: 'لم يتم اختيار صورة',
  camera: 'الكاميرا',
  change: 'تغيير',
  choosePhoto: 'اختيار صورة',
  whichEye: 'أي عين؟',
  left: 'اليسرى',
  right: 'اليمنى',
  notSure: 'غير متأكد',
  notesForDoctor: 'ملاحظات للطبيب (اختياري)',
  notesPlaceholder: 'مثال: زغللة في النظر منذ أسبوعين',
  analyze: 'تحليل الصورة',
  analyzing: 'جارٍ التحليل…',
  cameraPermission: 'نحتاج إذن الكاميرا لالتقاط صورة.',

  demoBanner: 'وضع تجريبي — النموذج المدرَّب غير مثبت على الخادم بعد، لذلك هذه النتيجة ليست حقيقية.',
  diagnosisReviewed: 'التشخيص (بعد مراجعة الطبيب)',
  aiResult: 'نتيجة الفحص بالذكاء الاصطناعي',
  aiConfidence: 'نسبة ثقة الذكاء الاصطناعي: {p}',
  rejectedBanner: 'رفض الطبيب هذا الفحص (مثلاً لأن جودة الصورة ضعيفة). اقرأ ملاحظة الطبيب وارفع صورة جديدة.',
  urgencyRoutine: 'يُنصح بالمتابعة الدورية',
  urgencySoon: 'يُرجى زيارة طبيب العيون قريباً',
  doctor: 'الطبيب',
  doctorChanged: 'غيّر نتيجة الذكاء الاصطناعي من «{from}» إلى «{to}».',
  noNotes: 'لا توجد ملاحظات.',
  waitingDoctorBanner: 'سيراجع الطبيب هذه النتيجة، وستظهر ملاحظاته هنا.',
  image: 'الصورة',
  aiProbabilities: 'احتمالات الذكاء الاصطناعي',
  advice: 'نصائح',
  backHome: 'العودة للرئيسية',
  heatmapTab: 'تركيز الذكاء الاصطناعي',
  originalTab: 'الصورة الأصلية',
  heatmapCaption: 'المناطق الحمراء هي الأكثر تأثيراً في قرار الذكاء الاصطناعي (Grad-CAM).',
  leftEye: 'العين اليسرى',
  rightEye: 'العين اليمنى',
  eye: 'العين',
  aiShort: 'الذكاء الاصطناعي {p}',

  waiting: '{n} في الانتظار',
  queueSub: 'الأقدم أولاً. راجع نتيجة الذكاء الاصطناعي وأكّدها أو صحّحها.',
  allCaughtUp: 'لا توجد حالات منتظرة!',
  noReviews: 'لا توجد مراجعات بعد',
  demoShort: 'وضع تجريبي — نتيجة الذكاء الاصطناعي محاكاة.',
  years: '{n} سنة',
  medicalHistory: 'التاريخ المرضي',
  notProvided: 'غير مذكور.',
  patientNote: 'ملاحظة المريض',
  yourDiagnosis: 'تشخيصك',
  changingTo: 'أنت تغيّر نتيجة الذكاء الاصطناعي إلى «{label}».',
  notesForPatient: 'ملاحظات للمريض',
  notesPatientPlaceholder: 'الملاحظات، النصائح، موعد المتابعة…',
  confirmDiagnosis: 'تأكيد التشخيص',
  rejectScan: 'رفض الفحص (صورة غير واضحة / إعادة تصوير)',
  rejectNeedsNote: 'من فضلك اكتب سبب الرفض (المريض سيراه).',

  patients: 'المرضى',
  doctors: 'الأطباء',
  admins: 'المسؤولون',
  scans: 'الفحوصات',
  total: 'الإجمالي',
  pending: 'في الانتظار',
  reviewed: 'تمت مراجعتها',
  distribution: 'توزيع نتائج الذكاء الاصطناعي',
  aiModel: 'نموذج الذكاء الاصطناعي',
  demoModelBanner: 'هذا النموذج يعمل في الوضع التجريبي. ضع ملفي ocuscan_model.keras و model_meta.json في مجلد backend/models/<النوع> ثم أعد تشغيل الخادم.',
  version: 'الإصدار: {v}',
  metrics: 'الدقة {a} · Macro F1 {f} · AUC {auc}',
  addDoctorUser: 'إضافة طبيب / مستخدم',
  all: 'الكل',
  you: '(أنت)',
  disableAccount: 'إيقاف الحساب',
  enableAccount: 'إعادة تفعيل الحساب',
  disabledNote: 'موقوف — لا يمكنه تسجيل الدخول، والسجلات الطبية محفوظة.',
  role: 'الصلاحية',
  doctorPlaceholder: 'د. …',
  tempPassword: 'كلمة مرور مؤقتة',

  age: 'السن',
  historyLongPlaceholder: 'مثال: سكر منذ 8 سنوات، ضغط مرتفع، عملية سابقة في العين…',
  historyVisible: 'يرى طبيبك هذه المعلومات عند مراجعة فحوصاتك.',
  saveChanges: 'حفظ التعديلات',
  saved: 'تم الحفظ.',
  session: 'الجلسة',
  logOut: 'تسجيل الخروج',
  savedAccounts: 'الحسابات المحفوظة على هذا الجهاز',
  tapToContinue: 'اضغط للمتابعة',
  needsPassword: 'أدخل كلمة المرور للمتابعة',
  sessionExpired: 'من فضلك أدخل كلمة المرور للمتابعة.',
  orUseAnother: 'أو سجّل الدخول بحساب آخر',
  switchAccount: 'تبديل الحساب',
  removeAccount: 'إزالة من هذا الجهاز',
  serverLabel: 'الخادم: {url}',
  restartForDirection: 'أغلق التطبيق وافتحه مرة أخرى لتغيير اتجاه الواجهة.',

  role_patient: 'مريض',
  role_doctor: 'طبيب',
  role_admin: 'مسؤول النظام',
  status_pending: 'في انتظار الطبيب',
  status_confirmed: 'راجعه الطبيب',
  status_rejected: 'مرفوض',

  urgencyUrgent: 'يُرجى زيارة طبيب العيون في أسرع وقت',
  scanTypeQuestion: 'نوع الصورة؟',
  typeExternal: 'صورة للعين (كاميرا الموبايل)',
  typeExternalSub: 'الرمد، التهاب القزحية، المياه البيضاء، ارتخاء الجفن',
  typeFundus: 'صورة قاع العين (من عيادة الرمد)',
  typeFundusSub: 'اعتلال الشبكية السكري، المياه الزرقاء، ضمور الشبكية وغيرها',
  typeExternalShort: 'صورة العين',
  typeFundusShort: 'صورة قاع العين',
  externalTip: 'صوّر عيناً واحدة عن قرب في إضاءة جيدة، وانظر مباشرة للكاميرا مع فتح العين جيداً.',
  'label:Conjunctivitis': 'التهاب الملتحمة (الرمد)',
  'label:Uveitis': 'التهاب القزحية',
  'label:Eyelid Drooping': 'ارتخاء الجفن',
  'label:Normal': 'سليمة',
  'label:Diabetic Retinopathy': 'اعتلال الشبكية السكري',
  'label:Glaucoma': 'المياه الزرقاء (الجلوكوما)',
  'label:Cataract': 'المياه البيضاء (الكتاراكت)',
  'label:AMD': 'ضمور الشبكية المرتبط بالسن',
  'label:Hypertensive Retinopathy': 'اعتلال الشبكية من ارتفاع الضغط',
  'label:Pathological Myopia': 'قصر النظر المرضي',
  'label:Other': 'تغيّرات أخرى في الشبكية',
};

const dictionaries: Record<Lang, Record<Key, string>> = { en, ar };

type I18nState = {
  lang: Lang;
  isRTL: boolean;
  t: (key: Key, vars?: Record<string, string | number>) => string;
  label: (name: string) => string;
  setLang: (lang: Lang) => Promise<void>;
};

const I18nContext = createContext<I18nState | null>(null);

function deviceLang(): Lang {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

function applyDirection(lang: Lang) {
  const rtl = lang === 'ar';
  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = lang;
    }
    return false;
  }
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return I18nManager.isRTL !== rtl;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = (await getItem(LANG_KEY)) as Lang | null;
      const initial = saved === 'ar' || saved === 'en' ? saved : deviceLang();
      setApiLang(initial);
      applyDirection(initial);
      setLangState(initial);
      setReady(true);
    })();
  }, []);

  const setLang = useCallback(async (next: Lang) => {
    await setItem(LANG_KEY, next);
    setApiLang(next);
    setLangState(next);
    const needsReload = applyDirection(next);
    if (needsReload) {
      try {
        DevSettings.reload();
      } catch {
      }
    }
  }, []);

  const value = useMemo<I18nState>(() => {
    const dict = dictionaries[lang];
    const t = (key: Key, vars?: Record<string, string | number>) => {
      let text = dict[key] ?? en[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, String(v));
      return text;
    };
    return {
      lang,
      isRTL: lang === 'ar',
      t,
      label: (name: string) => (dict[`label:${name}` as Key] ?? name),
      setLang,
    };
  }, [lang, setLang]);

  if (!ready) return null;
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
