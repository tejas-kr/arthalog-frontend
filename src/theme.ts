// Design tokens from arthalog/design/DESIGN.md §3 — do not hard-code colours in screens.
export const colors = {
  brand: '#0E6B5C',
  brandInk: '#0A4A3F',
  accentAmber: '#B45309',
  accentAmberBg: '#FEF3C7',
  bankViolet: '#6D28D9',
  bankVioletBg: '#EDE9FE',
  danger: '#DC2626',
  ink: '#14201D',
  muted: '#5B6B66',
  bg: '#F6F8F7',
  surface: '#FFFFFF',
  border: '#D8E2DE',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { chip: 12, card: 16, sheet: 20 } as const;

// Category dot palette (DESIGN.md §3). NOT DEFINED always amber + label.
export const categoryColors: Record<string, string> = {
  'NOT DEFINED': colors.accentAmber,
  Food: '#0E6B5C',
  Travel: '#0284C7',
  Shopping: '#E11D48',
  Bills: '#EA580C',
  Health: '#65A30D',
  Entertainment: '#6D28D9',
  Education: '#0284C7',
  Salary: '#0E6B5C',
  Other: '#64748B',
};

export const categoryPresets = [
  'NOT DEFINED',
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Health',
  'Entertainment',
  'Education',
  'Salary',
  'Other',
] as const;

export function categoryColor(category: string): string {
  return categoryColors[category] ?? '#64748B';
}
