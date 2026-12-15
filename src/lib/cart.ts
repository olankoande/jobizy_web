import { useEffect, useState } from "react";
import type { ServiceItem } from "../types";

/**
 * Panier des services a prix fixe. Une commande = un service (un prestataire),
 * donc le panier contient les prestations d'un seul service a la fois.
 */
export type CartState = {
  service_id: string;
  service_slug: string;
  service_name: string;
  quantities: Record<string, number>;
};

const STORAGE_KEY = "jobizy_fixed_cart";
const EVENT = "jobizy-cart-change";

export function readCart(): CartState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const cart = raw ? (JSON.parse(raw) as CartState) : null;
    return cart && cart.service_slug ? cart : null;
  } catch {
    return null;
  }
}

export function writeCart(cart: CartState | null) {
  if (!cart || Object.values(cart.quantities).every((quantity) => quantity <= 0)) {
    window.localStorage.removeItem(STORAGE_KEY);
  } else {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearCart() {
  writeCart(null);
}

export function cartCount(cart: CartState | null) {
  if (!cart) return 0;
  return Object.values(cart.quantities).reduce((sum, quantity) => sum + Math.max(0, quantity), 0);
}

/** Quantite suivante en respectant min / max / pas de la prestation. */
export function nextQuantity(item: Pick<ServiceItem, "min_quantity" | "max_quantity" | "quantity_step">, current: number, delta: number) {
  const step = Math.max(1, item.quantity_step ?? 1);
  const min = Math.max(1, item.min_quantity ?? 1);
  let next = current + delta * step;
  if (delta > 0 && current === 0) next = Math.max(min, step);
  if (delta < 0 && next < min) next = 0;
  if (item.max_quantity && next > item.max_quantity) next = item.max_quantity;
  return Math.max(0, next);
}

/**
 * Change la quantite d'une prestation. Si le panier contient un autre service,
 * demande confirmation avant de le vider. Retourne false si l'utilisateur refuse.
 */
export function setCartQuantity(
  service: { id: string; slug: string; name: string },
  itemId: string,
  quantity: number,
  confirmReplace: (otherServiceName: string) => boolean,
) {
  let cart = readCart();
  if (cart && cart.service_id !== service.id && cartCount(cart) > 0) {
    if (!confirmReplace(cart.service_name)) return false;
    cart = null;
  }
  const next: CartState = cart ?? { service_id: service.id, service_slug: service.slug, service_name: service.name, quantities: {} };
  next.quantities = { ...next.quantities, [itemId]: quantity };
  if (quantity <= 0) delete next.quantities[itemId];
  writeCart(next);
  return true;
}

export function useCart() {
  const [cart, setCart] = useState<CartState | null>(() => readCart());
  useEffect(() => {
    const sync = () => setCart(readCart());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return cart;
}
