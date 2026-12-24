/** Demo only, do not merge. Returns the initials of the first two words of a name, e.g. "Asha Rao" gives "AR". */
export const demoGetInitials = (name: string): string => {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase())
    .slice(0, 2)
    .join('');
};
