'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api, errorMessage } from '@/lib/api';
import type { Cart } from '@/lib/types';
import { useAuth } from './useAuth';

export const CART_KEY = ['cart'] as const;

export function useCart() {
  const { user } = useAuth();
  return useQuery({
    queryKey: CART_KEY,
    queryFn: async () => (await api.get<Cart>('/cart')).data,
    enabled: user?.role === 'customer',
  });
}

export function useCartMutations() {
  const qc = useQueryClient();
  const onSuccess = (cart: Cart) => qc.setQueryData(CART_KEY, cart);
  const onError = (err: unknown) => toast.error(errorMessage(err));

  return {
    add: useMutation({
      mutationFn: async (v: { productId: string; size: string; color?: string; quantity: number }) =>
        (await api.post<Cart>('/cart/items', v)).data,
      onSuccess: (cart) => {
        onSuccess(cart);
        toast.success('Added to cart');
      },
      onError,
    }),
    setQuantity: useMutation({
      mutationFn: async (v: { itemId: string; quantity: number }) =>
        (await api.patch<Cart>(`/cart/items/${v.itemId}`, { quantity: v.quantity })).data,
      onSuccess,
      onError,
    }),
    remove: useMutation({
      mutationFn: async (itemId: string) => (await api.delete<Cart>(`/cart/items/${itemId}`)).data,
      onSuccess,
      onError,
    }),
  };
}
