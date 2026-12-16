import { describe, expect, it } from 'vitest';
import { assertTransitionAllowed } from '../src/services/order.rules.js';

const base = { customer: 'c1', seller: 's1', kind: 'shop' as const, status: 'pending' as const };

describe('order state machine', () => {
  it('lets the owning seller confirm a pending order', () => {
    expect(() =>
      assertTransitionAllowed({ actorRole: 'seller', actorId: 's1', order: base, next: 'confirmed' }),
    ).not.toThrow();
  });

  it('hides orders from sellers who do not own them', () => {
    expect(() =>
      assertTransitionAllowed({ actorRole: 'seller', actorId: 's2', order: base, next: 'confirmed' }),
    ).toThrow(/not found/i);
  });

  it('does not let sellers touch custom (admin-fulfilled) orders', () => {
    expect(() =>
      assertTransitionAllowed({
        actorRole: 'seller',
        actorId: 's1',
        order: { ...base, kind: 'custom' },
        next: 'confirmed',
      }),
    ).toThrow();
  });

  it('lets a customer cancel only their own pending order', () => {
    expect(() =>
      assertTransitionAllowed({ actorRole: 'customer', actorId: 'c1', order: base, next: 'cancelled' }),
    ).not.toThrow();
    expect(() =>
      assertTransitionAllowed({ actorRole: 'customer', actorId: 'c2', order: base, next: 'cancelled' }),
    ).toThrow(/not found/i);
    expect(() =>
      assertTransitionAllowed({
        actorRole: 'customer',
        actorId: 'c1',
        order: { ...base, status: 'confirmed' },
        next: 'cancelled',
      }),
    ).toThrow(/pending/i);
  });

  it('never lets a customer confirm or deliver', () => {
    expect(() =>
      assertTransitionAllowed({ actorRole: 'customer', actorId: 'c1', order: base, next: 'confirmed' }),
    ).toThrow();
  });

  it('requires a reason when a seller or admin cancels', () => {
    expect(() =>
      assertTransitionAllowed({ actorRole: 'admin', actorId: 'a1', order: base, next: 'cancelled' }),
    ).toThrow(/reason/i);
    expect(() =>
      assertTransitionAllowed({ actorRole: 'admin', actorId: 'a1', order: base, next: 'cancelled', reason: 'Out of stock' }),
    ).not.toThrow();
  });

  it('treats delivered and cancelled as terminal', () => {
    for (const status of ['delivered', 'cancelled'] as const) {
      expect(() =>
        assertTransitionAllowed({ actorRole: 'admin', actorId: 'a1', order: { ...base, status }, next: 'confirmed' }),
      ).toThrow(/cannot be changed/i);
    }
  });

  it('cannot skip confirmation', () => {
    expect(() =>
      assertTransitionAllowed({ actorRole: 'admin', actorId: 'a1', order: base, next: 'delivered' }),
    ).toThrow(/cannot be changed/i);
  });
});
