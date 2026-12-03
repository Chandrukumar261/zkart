"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CartItem } from "@zkart/core/catalog-types";
import {
  getRegion,
  getStrings,
  type LocaleCode,
  type LocalizedStrings,
  type RegionConfig,
} from "@zkart/core/i18n";

export interface SavedConfiguration {
  productId: string;
  slug: string;
  title: string;
  finishId: string;
  finishName: string;
  finishColor: string;
  priceUsdCents: number;
}

interface CommerceContextValue {
  locale: LocaleCode;
  region: RegionConfig;
  strings: LocalizedStrings;
  setLocale: (next: LocaleCode) => void;
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  updateQty: (sku: string, quantity: number) => void;
  removeFromCart: (sku: string) => void;
  clearCart: () => void;
  savedConfigs: SavedConfiguration[];
  toggleSavedConfig: (config: SavedConfiguration) => void;
  promoCode: string;
  setPromoCode: (code: string) => void;
  bagCount: number;
}

const CommerceContext = createContext<CommerceContextValue | null>(null);

const STORAGE_CART_KEY = "zkart_cart_v1";
const STORAGE_LOCALE_KEY = "zkart_locale_v1";
const STORAGE_SAVED_KEY = "zkart_saved_3d_v1";
const STORE_EVENT = "zkart_store_change";

interface PersistedSnapshot {
  locale: LocaleCode;
  cart: CartItem[];
  savedConfigs: SavedConfiguration[];
}

const SERVER_SNAPSHOT: PersistedSnapshot = {
  locale: "en-US",
  cart: [],
  savedConfigs: [],
};

let cachedRawKey = "";
let cachedSnapshot: PersistedSnapshot = SERVER_SNAPSHOT;

function readClientSnapshot(): PersistedSnapshot {
  try {
    const rawLocale = window.localStorage.getItem(STORAGE_LOCALE_KEY) ?? "en-US";
    const rawCart = window.localStorage.getItem(STORAGE_CART_KEY) ?? "[]";
    const rawSaved = window.localStorage.getItem(STORAGE_SAVED_KEY) ?? "[]";
    const key = `${rawLocale}|${rawCart}|${rawSaved}`;
    if (key === cachedRawKey) {
      return cachedSnapshot;
    }
    cachedRawKey = key;
    cachedSnapshot = {
      locale: getRegion(rawLocale).locale,
      cart: JSON.parse(rawCart) as CartItem[],
      savedConfigs: JSON.parse(rawSaved) as SavedConfiguration[],
    };
    return cachedSnapshot;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

function subscribeStore(callback: () => void): () => void {
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(STORE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(STORE_EVENT, onChange);
  };
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(STORE_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function CommerceProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeStore,
    readClientSnapshot,
    () => SERVER_SNAPSHOT,
  );
  const [promoCode, setPromoCode] = useState<string>("");

  const region = getRegion(snapshot.locale);
  const strings = getStrings(snapshot.locale);

  useEffect(() => {
    document.documentElement.lang = region.locale;
    document.documentElement.dir = region.dir;
  }, [region.locale, region.dir]);

  const setLocale = (next: LocaleCode) => {
    writeStorage(STORAGE_LOCALE_KEY, next);
  };

  const addToCart = (item: CartItem) => {
    const existing = snapshot.cart.find((entry) => entry.sku === item.sku);
    const nextCart = existing
      ? snapshot.cart.map((entry) =>
          entry.sku === item.sku
            ? { ...entry, quantity: entry.quantity + item.quantity }
            : entry,
        )
      : [...snapshot.cart, item];
    writeStorage(STORAGE_CART_KEY, JSON.stringify(nextCart));
  };

  const updateQty = (sku: string, quantity: number) => {
    const nextCart =
      quantity <= 0
        ? snapshot.cart.filter((entry) => entry.sku !== sku)
        : snapshot.cart.map((entry) =>
            entry.sku === sku ? { ...entry, quantity } : entry,
          );
    writeStorage(STORAGE_CART_KEY, JSON.stringify(nextCart));
  };

  const removeFromCart = (sku: string) => {
    const nextCart = snapshot.cart.filter((entry) => entry.sku !== sku);
    writeStorage(STORAGE_CART_KEY, JSON.stringify(nextCart));
  };

  const clearCart = () => {
    writeStorage(STORAGE_CART_KEY, JSON.stringify([]));
    setPromoCode("");
  };

  const toggleSavedConfig = (config: SavedConfiguration) => {
    const exists = snapshot.savedConfigs.some(
      (item) =>
        item.productId === config.productId &&
        item.finishId === config.finishId,
    );
    const nextSaved = exists
      ? snapshot.savedConfigs.filter(
          (item) =>
            !(
              item.productId === config.productId &&
              item.finishId === config.finishId
            ),
        )
      : [...snapshot.savedConfigs, config];
    writeStorage(STORAGE_SAVED_KEY, JSON.stringify(nextSaved));
  };

  const bagCount = snapshot.cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CommerceContext.Provider
      value={{
        locale: snapshot.locale,
        region,
        strings,
        setLocale,
        cart: snapshot.cart,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        savedConfigs: snapshot.savedConfigs,
        toggleSavedConfig,
        promoCode,
        setPromoCode,
        bagCount,
      }}
    >
      {children}
    </CommerceContext.Provider>
  );
}

export function useCommerce(): CommerceContextValue {
  const ctx = useContext(CommerceContext);
  if (!ctx) {
    throw new Error("useCommerce must be used inside CommerceProvider");
  }
  return ctx;
}
