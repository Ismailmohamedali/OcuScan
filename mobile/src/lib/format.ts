import type { Key } from './i18n';

export const pct = (x: number) => `${Math.round(x * 100)}%`;

export function formatDate(iso: string, lang: 'en' | 'ar' = 'en') {
  const locale = lang === 'ar' ? 'ar-EG' : undefined;
  const d = new Date(iso);
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

export const eyeKey = (eye: string): Key => (eye === 'left' ? 'leftEye' : eye === 'right' ? 'rightEye' : 'eye');
