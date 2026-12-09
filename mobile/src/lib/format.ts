export const pct = (x: number) => `${Math.round(x * 100)}%`;

export function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export const eyeLabel = (eye: string) => (eye === 'left' ? 'Left eye' : eye === 'right' ? 'Right eye' : 'Eye');
