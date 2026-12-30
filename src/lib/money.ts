// Money is integer paise end-to-end (backend rule). Rupees exist only as
// the user's input/display string — conversion is string-based, never float.

/** "450", "450.5", "450.50" -> paise int, or null when invalid/non-positive. */
export function rupeesToPaise(value: string): number | null {
  const trimmed = value.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, frac = ''] = trimmed.split('.');
  const paise = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  return paise > 0 ? paise : null;
}

/** Paise int -> "450" / "450.50" (no symbol, for form prefill). */
export function paiseToRupees(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  return rem === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(rem).padStart(2, '0')}`;
}

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Paise int -> "₹450" / "₹450.50". */
export function formatPaise(paise: number): string {
  return inr.format(paise / 100);
}
