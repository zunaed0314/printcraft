import { LIMITS } from '../config/constants.js';

/** Single source of truth for custom T-shirt pricing (BDT). The client reads this via GET /api/meta. */
export const PRICING = {
  currency: 'BDT',
  /** White and black shirts are cheaper than dyed ones. */
  basePrice: { plain: 100, dyed: 200 },
  plainColors: ['#ffffff', '#000000'],
  perLayer: 150,
  maxLayers: LIMITS.maxDesignLayers,
  maxQuantity: LIMITS.maxCustomQuantity,
} as const;

export function unitPriceForDesign(color: string, layerCount: number): number {
  const isPlain = (PRICING.plainColors as readonly string[]).includes(color.toLowerCase());
  const base = isPlain ? PRICING.basePrice.plain : PRICING.basePrice.dyed;
  return base + layerCount * PRICING.perLayer;
}

export const lineTotal = (unitPrice: number, quantity: number): number => unitPrice * quantity;
