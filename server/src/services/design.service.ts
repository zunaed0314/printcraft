import { Design } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import type { DesignBodyInput } from '../validators/design.validators.js';
import { PRICING, unitPriceForDesign } from './pricing.service.js';
import { isOwnedUploadUrl, uploadFile } from './storage.service.js';

const STOCK_SRC = /^\/designer\/(icons|wordart)\/[a-z0-9_-]+\.png$/i;


function assertLayerSources(layers: DesignBodyInput['layers']) {
  layers.forEach((layer, index) => {
    const ok = layer.kind === 'upload' ? isOwnedUploadUrl(layer.src) : STOCK_SRC.test(layer.src);
    if (!ok) {
      throw AppError.unprocessable('Design contains an image that is not allowed', 'INVALID_LAYER_SOURCE', [
        { field: `layers.${index}.src`, message: 'Use a bundled icon/word-art or upload your own image' },
      ]);
    }
  });
}

const withPrice = <T extends { color: string; layers: unknown[] }>(design: T) => ({
  ...design,
  unitPrice: unitPriceForDesign(design.color, design.layers.length),
});

export async function uploadDesignAsset(file: { buffer: Buffer; mimetype: string }) {
  const stored = await uploadFile(file, 'designs');
  return { url: stored.url };
}

export async function createDesign(customerId: string, input: DesignBodyInput) {
  assertLayerSources(input.layers);
  const design = await Design.create({ ...input, customer: customerId });
  return withPrice(design.toObject());
}

export async function listDesigns(customerId: string, page: number, limit: number) {
  const { items, meta } = await paginate(Design, { customer: customerId }, { page, limit });
  return { items: (items as { color: string; layers: unknown[] }[]).map(withPrice), meta };
}

export async function getDesign(id: string, actor: { userId: string; role: string }) {
  const design = await Design.findById(id).lean();
  if (!design) throw AppError.notFound('Design not found');
  if (actor.role !== 'admin' && String(design.customer) !== actor.userId) throw AppError.notFound('Design not found');
  return withPrice(design);
}

export async function updateDesign(id: string, customerId: string, input: DesignBodyInput) {
  assertLayerSources(input.layers);
  const design = await Design.findOneAndUpdate(
    { _id: id, customer: customerId },
    { $set: { name: input.name, color: input.color, size: input.size, layers: input.layers } },
    { new: true, runValidators: true },
  ).lean();
  if (!design) throw AppError.notFound('Design not found');
  return withPrice(design);
}

export async function deleteDesign(id: string, customerId: string) {
  const result = await Design.deleteOne({ _id: id, customer: customerId });
  if (result.deletedCount === 0) throw AppError.notFound('Design not found');
}

export const pricingRules = PRICING;
