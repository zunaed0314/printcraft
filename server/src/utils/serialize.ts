import { ObjectId } from 'mongodb';

export function serialize(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 14) return value;
  if (value instanceof Date) return value;
  if (value instanceof ObjectId) return value.toString();

  if (Array.isArray(value)) {
    return value.map((item) => serialize(item, depth + 1));
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;

    // Handle any BSON ObjectId coming from another copy of the bson package.
    if (obj._bsontype === 'ObjectId' || obj._bsontype === 'ObjectID') {
      return String(value);
    }

    const result: Record<string, unknown> = {};
    for (const [key, fieldValue] of Object.entries(obj)) {
      if (key === '__v' || key === 'passwordHash') continue;
      const outputKey = key === '_id' ? 'id' : key;
      result[outputKey] = serialize(fieldValue, depth + 1);
    }
    return result;
  }

  return value;
}
