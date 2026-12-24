import { demoGetInitials } from './demoGetInitials';

describe('demoGetInitials', () => {
  it('should return the initials of the first two words', () => {
    expect(demoGetInitials('Asha Rao')).toBe('AR');
  });
});
