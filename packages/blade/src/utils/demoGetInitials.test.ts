import { demoGetInitials } from './demoGetInitials';

describe('demoGetInitials', () => {
  it('should return the initials of the first two words', () => {
    expect(demoGetInitials('Asha Rao')).toBe('AR');
  });

  it('should ignore extra and surrounding spaces', () => {
    expect(demoGetInitials('  Asha   Rao  Khan ')).toBe('AR');
  });

  it('should return an empty string for empty or whitespace-only input', () => {
    expect(demoGetInitials('')).toBe('');
    expect(demoGetInitials('   ')).toBe('');
  });
});
