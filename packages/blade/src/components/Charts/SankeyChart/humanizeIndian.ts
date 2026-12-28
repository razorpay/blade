// Truncates (never rounds up) to avoid overstating values. Thousands use "K", as Blade Amount
// and Intl's en-IN compact form do.
// Examples: 2550→2.5K, 17100→17.1K, 124500→1.24L, 410000→4.1L, 1000000→10L, 15000000→1.5Cr
//
// The truncation works on whole numbers (value / 1000 for lakh, value / 100 for thousands), not on
// fractions: (410000 / 1_00_000) * 100 is 409.99999… in floating point, which truncated to 4.09L.
export const humanizeIndian = (value: number): string => {
  if (value >= 1_00_00_000) {
    return `${Math.floor(value / 1_00_000) / 100}Cr`;
  }
  if (value >= 1_00_000) {
    return `${Math.floor(value / 1_000) / 100}L`;
  }
  if (value >= 1_000) {
    return `${Math.floor(value / 100) / 10}K`;
  }
  return String(value);
};
