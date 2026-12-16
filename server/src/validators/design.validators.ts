import { z } from 'zod';
import { LAYER_KINDS, LIMITS } from '../config/constants.js';
import { paginationSchema } from '../utils/pagination.js';
import { sizeSchema } from './common.js';

/** Accepts #rgb or #rrggbb and always returns lowercase #rrggbb. */
export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Color must be a hex value like #ff8800')
  .transform((v) => {
    const hex = v.toLowerCase();
    return hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
  });

const fraction = (min: number, max: number) => z.number().finite().min(min).max(max);

export const layerSchema = z.object({
  kind: z.enum(LAYER_KINDS),
  src: z.string().trim().min(1).max(500),
  x: fraction(-1, 2),
  y: fraction(-1, 2),
  width: fraction(0.02, 2),
  height: fraction(0.02, 2),
  rotation: fraction(-63, 63),
});

export const designBodySchema = z.object({
  name: z.string().trim().max(60).optional(),
  color: hexColorSchema,
  size: sizeSchema,
  layers: z.array(layerSchema).max(LIMITS.maxDesignLayers, `A design can have at most ${LIMITS.maxDesignLayers} layers`),
});
export type DesignBodyInput = z.infer<typeof designBodySchema>;

export const listDesignsQuerySchema = paginationSchema;
