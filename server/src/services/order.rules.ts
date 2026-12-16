import type { OrderKind, OrderStatus, Role } from '../config/constants.js';
import { AppError } from '../utils/appError.js';

/** The order life-cycle. Terminal states (delivered / cancelled) can never change again. */
export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export interface TransitionContext {
  actorRole: Role;
  actorId: string;
  order: { customer: string; seller?: string; kind: OrderKind; status: OrderStatus };
  next: OrderStatus;
  reason?: string;
}


export function assertTransitionAllowed({ actorRole, actorId, order, next, reason }: TransitionContext): void {
  if (!TRANSITIONS[order.status].includes(next)) {
    throw AppError.conflict(`An order that is ${order.status} cannot be changed to ${next}`, 'INVALID_TRANSITION');
  }

  if (actorRole === 'customer') {
    if (order.customer !== actorId) throw AppError.notFound('Order not found');
    if (next !== 'cancelled' || order.status !== 'pending') {
      throw AppError.forbidden('You can only cancel an order while it is still pending', 'CUSTOMER_CANNOT_CHANGE');
    }
    return;
  }

  if (actorRole === 'seller') {
    if (order.kind !== 'shop' || order.seller !== actorId) throw AppError.notFound('Order not found');
  }

  if (next === 'cancelled' && !reason) {
    throw AppError.unprocessable('A reason is required to cancel an order', 'REASON_REQUIRED', [
      { field: 'reason', message: 'A reason is required to cancel an order' },
    ]);
  }
}
