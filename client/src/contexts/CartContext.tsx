import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
  variant?: string; // e.g., "26cm" or "30cm" for pizzas
  extras?: string[]; // e.g., ["ohne Zwiebeln", "mit Käse"] for döner
}

/**
 * Slice 1, Phase E: Lieferung/Abholung war vorher zweimal unabhängig gehalten
 * (Menu.tsx: `orderMode: 'lieferung' | 'abholung'`, rein kosmetisch ohne Wirkung;
 * Checkout.tsx: `orderType: 'delivery' | 'pickup'`, autoritativ für den Checkout) —
 * zwei konkurrierende Wahrheiten mit sogar unterschiedlichem Werte-Vokabular. Jetzt
 * eine gemeinsame Quelle hier im CartContext, mit denselben Werten wie der Server
 * (`shared/order-validation.ts` OrderInputSchema.orderType), persistiert wie der
 * Warenkorb selbst, damit der Zustand Menu → Product → Cart → Checkout überlebt.
 */
export type OrderType = 'delivery' | 'pickup';

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (id: number, variant?: string, extras?: string[]) => void;
  updateQuantity: (id: number, quantity: number, variant?: string, extras?: string[]) => void;
  clearCart: () => void;
  getTotalPrice: () => number;
  getTotalItems: () => number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'calwer_cart';
const ORDER_TYPE_STORAGE_KEY = 'calwer_order_type';

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [isOpen, setIsOpen] = useState(false);
  const [orderType, setOrderTypeState] = useState<OrderType>(() => {
    try {
      const stored = localStorage.getItem(ORDER_TYPE_STORAGE_KEY);
      return stored === 'pickup' ? 'pickup' : 'delivery';
    } catch {
      return 'delivery';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // localStorage not available (e.g. private mode quota)
    }
  }, [items]);

  const setOrderType = (type: OrderType) => {
    setOrderTypeState(type);
    try {
      localStorage.setItem(ORDER_TYPE_STORAGE_KEY, type);
    } catch {
      // localStorage not available (e.g. private mode quota)
    }
  };

  const extrasKey = (e?: string[]) => (e ?? []).slice().sort().join('|');

  const addItem = (newItem: Omit<CartItem, 'quantity'>) => {
    setItems(prev => {
      const existingIndex = prev.findIndex(
        item => item.id === newItem.id && item.variant === newItem.variant && extrasKey(item.extras) === extrasKey(newItem.extras)
      );

      if (existingIndex > -1) {
        // Update quantity of existing item
        const updated = [...prev];
        updated[existingIndex].quantity += 1;
        return updated;
      }

      // Add new item
      return [...prev, { ...newItem, quantity: 1 }];
    });
  };

  const removeItem = (id: number, variant?: string, extras?: string[]) => {
    setItems(prev =>
      prev.filter(item => !(item.id === id && item.variant === variant && extrasKey(item.extras) === extrasKey(extras)))
    );
  };

  const updateQuantity = (id: number, quantity: number, variant?: string, extras?: string[]) => {
    if (quantity <= 0) {
      removeItem(id, variant, extras);
      return;
    }

    setItems(prev =>
      prev.map(item =>
        item.id === id && item.variant === variant && extrasKey(item.extras) === extrasKey(extras)
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const getTotalPrice = () => {
    return items.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getTotalItems = () => {
    return items.reduce((total, item) => total + item.quantity, 0);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        getTotalPrice,
        getTotalItems,
        isOpen,
        setIsOpen,
        orderType,
        setOrderType,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}
