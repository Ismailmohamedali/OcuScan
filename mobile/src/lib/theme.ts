export const colors = {
  primary: '#0B6E8A',
  primaryDark: '#084E63',
  primarySoft: '#E3F1F5',
  ink: '#10242F',
  muted: '#5E7380',
  border: '#DCE6EB',
  bg: '#F4F8FA',
  card: '#FFFFFF',
  danger: '#C8463D',
  dangerSoft: '#FBE9E7',
  success: '#2E8B57',
  successSoft: '#E5F4EC',
  warning: '#C77A12',
  warningSoft: '#FDF1DF',
};

export const labelColors: Record<string, string> = {
  Normal: '#2E8B57',
  'Diabetic Retinopathy': '#D9822B',
  Glaucoma: '#3566C9',
  Cataract: '#8A57C9',
  AMD: '#C2410C',
  'Hypertensive Retinopathy': '#B83280',
  'Pathological Myopia': '#0E7490',
  Conjunctivitis: '#DC2626',
  Uveitis: '#BE123C',
  'Eyelid Drooping': '#0D9488',
  Other: '#64748B',
};

export const statusStyle = {
  pending: { color: colors.warning, bg: colors.warningSoft },
  confirmed: { color: colors.success, bg: colors.successSoft },
  rejected: { color: colors.danger, bg: colors.dangerSoft },
} as const;

export const radius = { sm: 8, md: 14, lg: 20 };
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
