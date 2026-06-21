import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Vegetable } from './types';

export interface CartLine {
  vegetableId: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  add: (veg: Vegetable, qty?: number) => void;
  setQty: (vegetableId: string, qty: number) => void;
  remove: (vegetableId: string) => void;
  clear: () => void;
  subtotal: () => number;
  count: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (veg, qty = 1) =>
        set((state) => {
          const existing = state.lines.find((l) => l.vegetableId === veg.id);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.vegetableId === veg.id ? { ...l, quantity: l.quantity + qty } : l,
              ),
            };
          }
          return {
            lines: [
              ...state.lines,
              {
                vegetableId: veg.id,
                name: veg.name,
                unit: veg.unit,
                price: Number(veg.price),
                quantity: qty,
              },
            ],
          };
        }),
      setQty: (vegetableId, qty) =>
        set((state) => ({
          lines:
            qty <= 0
              ? state.lines.filter((l) => l.vegetableId !== vegetableId)
              : state.lines.map((l) => (l.vegetableId === vegetableId ? { ...l, quantity: qty } : l)),
        })),
      remove: (vegetableId) =>
        set((state) => ({ lines: state.lines.filter((l) => l.vegetableId !== vegetableId) })),
      clear: () => set({ lines: [] }),
      subtotal: () => get().lines.reduce((sum, l) => sum + l.price * l.quantity, 0),
      count: () => get().lines.reduce((sum, l) => sum + l.quantity, 0),
    }),
    { name: 'freshveg-cart' },
  ),
);
