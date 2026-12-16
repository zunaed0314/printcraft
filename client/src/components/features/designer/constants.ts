/**
 * The printable area on the 500x500 shirt photo, as fractions of the (square) stage.
 * Layer geometry is stored relative to this box so a design looks identical at any screen size.
 */
export const PRINT_AREA = { left: 0.29, top: 0.2, width: 0.42, height: 0.54 } as const;
/** printWidth / printHeight in pixels (the stage is square, so fractions can be compared directly). */
export const PRINT_RATIO = PRINT_AREA.width / PRINT_AREA.height;

export const ICONS = Array.from({ length: 12 }, (_, i) => `/designer/icons/${i + 1}.png`);
export const WORDART = Array.from({ length: 11 }, (_, i) => `/designer/wordart/${i + 1}.png`);

export const SHIRT_COLORS = [
  '#ffffff', '#000000', '#e53935', '#fb8c00', '#fdd835', '#43a047',
  '#00897b', '#1e88e5', '#3949ab', '#8e24aa', '#d81b60', '#6d4c41', '#757575', '#90a4ae',
];
