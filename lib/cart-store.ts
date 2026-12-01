"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/lib/order";

type CartState = {
  items: CartItem[];
  add: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clear: () => void;
};
export const useCart = create<CartState>()(persist((set) => ({
  items: [],
  add: (id) => set(state => {
    const existing = state.items.find(item => item.productId === id);
    return { items: existing
      ? state.items.map(item => item.productId === id ? { ...item, quantity: Math.min(99, item.quantity + 1) } : item)
      : [...state.items, { productId: id, quantity: 1 }] };
  }),
  setQuantity: (id, quantity) => set(state => ({ items: quantity <= 0
    ? state.items.filter(item => item.productId !== id)
    : state.items.map(item => item.productId === id ? { ...item, quantity: Math.min(99, Math.floor(quantity)) } : item) })),
  clear: () => set({ items: [] })
}), { name: "didi-bag-v1", skipHydration: true, partialize: state => ({ items: state.items }) }));
