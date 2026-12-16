import { ObjectId } from 'mongodb';
import { designsCollection, toObjectId } from '../db/collections.js';
import type { DesignDoc } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import type { DesignBodyInput } from '../validators/design.validators.js';
import { PRICING, unitPriceForDesign } from './pricing.service.js';
import { isOwnedUploadUrl, uploadFile } from './storage.service.js';

const STOCK_ARTWORK_PATTERN = /^\/designer\/(icons|wordart)\/[a-z0-9_-]+\.png$/i;


function assertLayerSourcesAllowed(layers: DesignBodyInput['layers']): void {
  layers.forEach((layer, index) => {
    const isAllowed =
      layer.kind === 'upload'
        ? isOwnedUploadUrl(layer.src)
        : STOCK_ARTWORK_PATTERN.test(layer.src);

    if (!isAllowed) {
      throw AppError.unprocessable('Design contains an image that is not allowed', 'INVALID_LAYER_SOURCE', [
        { field: `layers.${index}.src`, message: 'Use a bundled icon/word-art or upload your own image' },
      ]);
    }
  });
}

function attachUnitPrice(design: DesignDoc) {
  return {
    ...design,
    unitPrice: unitPriceForDesign(design.color, design.layers.length),
  };
}

export async function uploadDesignAsset(file: { buffer: Buffer; mimetype: string }) {
  const stored = await uploadFile(file, 'designs');
  return { url: stored.url };
}

export async function createDesign(customerId: string, input: DesignBodyInput) {
  assertLayerSourcesAllowed(input.layers);

  const now = new Date();
  const newDesign: DesignDoc = {
    _id: new ObjectId(),
    customer: toObjectId(customerId),
    ...(input.name !== undefined ? { name: input.name } : {}),
    color: input.color,
    size: input.size,
    layers: input.layers,
    createdAt: now,
    updatedAt: now,
  };

  await designsCollection().insertOne(newDesign);
  return attachUnitPrice(newDesign);
}

export async function listDesigns(customerId: string, page: number, limit: number) {
  const { items, meta } = await paginate(
    designsCollection(),
    { customer: toObjectId(customerId) },
    { page, limit },
  );

  return {
    items: items.map(attachUnitPrice),
    meta,
  };
}

export async function getDesign(designId: string, actor: { userId: string; role: string }) {
  const design = await designsCollection().findOne({ _id: toObjectId(designId) });

  if (!design) {
    throw AppError.notFound('Design not found');
  }

  const isOwner = design.customer.toString() === actor.userId;
  if (actor.role !== 'admin' && !isOwner) {
    throw AppError.notFound('Design not found');
  }

  return attachUnitPrice(design);
}

export async function updateDesign(designId: string, customerId: string, input: DesignBodyInput) {
  assertLayerSourcesAllowed(input.layers);

  const updatedDesign = await designsCollection().findOneAndUpdate(
    { _id: toObjectId(designId), customer: toObjectId(customerId) },
    {
      $set: {
        name: input.name,
        color: input.color,
        size: input.size,
        layers: input.layers,
        updatedAt: new Date(),
      },
    },
    { returnDocument: 'after' },
  );

  if (!updatedDesign) {
    throw AppError.notFound('Design not found');
  }

  return attachUnitPrice(updatedDesign);
}

export async function deleteDesign(designId: string, customerId: string) {
  const result = await designsCollection().deleteOne({
    _id: toObjectId(designId),
    customer: toObjectId(customerId),
  });

  if (result.deletedCount === 0) {
    throw AppError.notFound('Design not found');
  }
}

export const pricingRules = PRICING;
