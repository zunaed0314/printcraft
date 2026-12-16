import { Schema } from 'mongoose';

export interface IStoredFile {
  url: string;
  publicId: string;
  resourceType?: string;
  mimeType?: string;
  bytes?: number;
}

export const storedFileSchema = new Schema<IStoredFile>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    resourceType: { type: String },
    mimeType: { type: String },
    bytes: { type: Number },
  },
  { _id: false },
);
