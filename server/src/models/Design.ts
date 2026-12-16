import { Schema, model, type Types } from 'mongoose';
import { LAYER_KINDS, SIZES, type LayerKind, type Size } from '../config/constants.js';

/** Layer geometry is stored as fractions (0..1) of the print area so it is resolution independent. */
export interface IDesignLayer {
  kind: LayerKind;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface IDesign {
  _id: Types.ObjectId;
  customer: Types.ObjectId;
  name?: string;
  color: string;
  size: Size;
  layers: IDesignLayer[];
  createdAt: Date;
  updatedAt: Date;
}

export const designLayerSchema = new Schema<IDesignLayer>(
  {
    kind: { type: String, enum: LAYER_KINDS, required: true },
    src: { type: String, required: true, maxlength: 500 },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    rotation: { type: Number, default: 0 },
  },
  { _id: false },
);

const designSchema = new Schema<IDesign>(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, trim: true, maxlength: 60 },
    color: { type: String, required: true, lowercase: true },
    size: { type: String, enum: SIZES, required: true },
    layers: { type: [designLayerSchema], default: [] },
  },
  { timestamps: true },
);

designSchema.index({ customer: 1, createdAt: -1 });

export const Design = model<IDesign>('Design', designSchema);
