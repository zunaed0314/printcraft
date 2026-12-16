export const escapeRegex = (input: string): string => input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const containsRegex = (input: string): RegExp => new RegExp(escapeRegex(input.trim()), 'i');
