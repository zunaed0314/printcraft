import type { ObjectId } from 'mongodb';
import type { LayerKind, Size } from '../config/constants.js';


export interface DesignLayer {
  kind: LayerKind;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

/** Document stored in the MongoDB `designs` collection. */
export interface DesignDoc {
  _id: ObjectId;
  customer: ObjectId;
  name?: string;
  color: string;
  size: Size;
  layers: DesignLayer[];
  createdAt: Date;
  updatedAt: Date;
}
