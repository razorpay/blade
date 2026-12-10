import { humanizeIndian } from '../humanizeIndian';

describe('humanizeIndian', () => {
  it('should abbreviate in lakh and crore, and thousands with "K" as Blade Amount does', () => {
    expect(humanizeIndian(999)).toBe('999');
    expect(humanizeIndian(2550)).toBe('2.5K');
    expect(humanizeIndian(74400)).toBe('74.4K');
    expect(humanizeIndian(124500)).toBe('1.24L');
    expect(humanizeIndian(1000000)).toBe('10L');
    expect(humanizeIndian(15000000)).toBe('1.5Cr');
  });

  it('should not lose a digit to floating point: 4,10,000 is 4.1L, not 4.09L', () => {
    expect(humanizeIndian(410000)).toBe('4.1L');
    expect(humanizeIndian(4100000)).toBe('41L');
    expect(humanizeIndian(41000000)).toBe('4.1Cr');
    expect(humanizeIndian(4100)).toBe('4.1K');
  });

  it('should truncate, never round up', () => {
    expect(humanizeIndian(129999)).toBe('1.29L');
    expect(humanizeIndian(2599)).toBe('2.5K');
  });
});
