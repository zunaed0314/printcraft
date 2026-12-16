export const formatMoney = (amount: number): string => `৳${amount.toLocaleString('en-US')}`;

export const formatDate = (iso?: string): string =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const formatDateTime = (iso?: string): string =>
  iso
    ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

export const cssColor = (value: string): string | undefined => {
  if (typeof CSS !== 'undefined' && CSS.supports?.('color', value)) return value;
  return /^#?[0-9a-f]{3,8}$/i.test(value) ? (value.startsWith('#') ? value : `#${value}`) : undefined;
};
