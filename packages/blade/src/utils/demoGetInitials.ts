/** Demo only, do not merge. Returns the initials of a name, e.g. "Asha Rao" gives "AR". */
export const demoGetInitials = (name: string): string => {
  const words = name.split(' ');
  return words
    .map((word) => word[0].toUpperCase())
    .slice(0, 2)
    .join('');
};
