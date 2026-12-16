import { ObjectId } from 'mongodb';
import { describe, expect, it } from 'vitest';
import { toIdVariants, toObjectId } from '../src/db/collections.js';
import { generateOrderNumber, sha256 } from '../src/utils/crypto.js';
import { detectFileType } from '../src/utils/fileType.js';
import { buildMeta } from '../src/utils/pagination.js';
import { escapeRegex } from '../src/utils/regex.js';
import { serialize } from '../src/utils/serialize.js';

describe('pagination meta', () => {
  it('computes pages and flags', () => {
    expect(buildMeta(1, 10, 25)).toEqual({
      page: 1,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNext: true,
      hasPrev: false,
    });
    expect(buildMeta(3, 10, 25).hasNext).toBe(false);
  });

  it('always reports at least one page', () => {
    expect(buildMeta(1, 10, 0).totalPages).toBe(1);
  });
});

describe('escapeRegex', () => {
  it('neutralises regex metacharacters', () => {
    const rx = new RegExp(escapeRegex('a.*(b)+'));
    expect(rx.test('a.*(b)+')).toBe(true);
    expect(rx.test('aaaab')).toBe(false);
  });
});

describe('detectFileType', () => {
  it('recognises real PNG / JPEG / PDF content and rejects forged files', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const pdf = Buffer.from('%PDF-1.7 hello world');
    expect(detectFileType(png)?.mime).toBe('image/png');
    expect(detectFileType(jpg)?.mime).toBe('image/jpeg');
    expect(detectFileType(pdf)?.mime).toBe('application/pdf');
    expect(detectFileType(Buffer.from('<?php echo 1; ?> not an image at all'))).toBeNull();
  });
});

describe('crypto helpers', () => {
  it('builds order numbers in the expected format', () => {
    expect(generateOrderNumber()).toMatch(/^PC-\d{6}-[A-Z2-9]{6}$/);
  });

  it('hashes deterministically', () => {
    expect(sha256('abc')).toBe(sha256('abc'));
    expect(sha256('abc')).not.toBe(sha256('abd'));
  });
});

describe('serialize', () => {
  it('maps _id to id and strips sensitive/internal fields', () => {
    const id = new ObjectId();
    const out = serialize({
      _id: id,
      __v: 0,
      passwordHash: 'x',
      name: 'n',
      nested: [{ _id: id }],
    }) as Record<string, unknown>;
    expect(out).toEqual({ id: id.toString(), name: 'n', nested: [{ id: id.toString() }] });
  });
});

describe('MongoDB ID helpers', () => {
  it('converts valid hex strings to ObjectId and rejects malformed IDs', () => {
    const id = new ObjectId();
    expect(toObjectId(id.toString()).equals(id)).toBe(true);
    expect(() => toObjectId('not-a-valid-id')).toThrow(/Invalid id/);
    expect(toIdVariants(id.toString())).toHaveLength(2);
  });
});
