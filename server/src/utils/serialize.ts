import { Types } from 'mongoose';


export function serialize(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 14) return value;
  if (value instanceof Date) return value;
  if (value instanceof Types.ObjectId) return value.toString();
  if (Array.isArray(value)) return value.map((v) => serialize(v, depth + 1));
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (typeof obj.toObject === 'function') {
      return serialize((obj as { toObject: () => unknown }).toObject(), depth + 1);
    }
    if (obj._bsontype === 'ObjectId' || obj._bsontype === 'ObjectID') return String(value);
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(obj)) {
      if (key === '__v' || key === 'passwordHash') continue;
      out[key === '_id' ? 'id' : key] = serialize(val, depth + 1);
    }
    return out;
  }
  return value;
}
