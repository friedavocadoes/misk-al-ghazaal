'use client';
/**
 * Customer account state and the calls a real backend will answer.
 *
 * INTEGRATION POINT: every async function below is where the shop backend (Shopify customer
 * accounts, or your own API) plugs in. Until then they work with sample data in development
 * (config.showDrafts) and politely refuse in production, so nothing fake reaches customers.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { config } from './config';
import { demoOrders, demoGiftCards, type AccountOrder } from '@/data/demo-account';

export type { AccountOrder };

export interface Address {
  id: string;
  label: string;
  name: string;
  phone: string;
  emirate: string;
  area: string;
  street: string;
  isDefault: boolean;
}
export interface User {
  name: string;
  email: string;
  phone: string;
  marketing: boolean;
}
export interface Prefs {
  launches: boolean;
  offers: boolean;
  journal: boolean;
  orders: boolean;
}

interface AccountState {
  user: User | null;
  addresses: Address[];
  prefs: Prefs;
  setUser: (u: User | null) => void;
  saveAddress: (a: Address) => void;
  removeAddress: (id: string) => void;
  setDefault: (id: string) => void;
  setPrefs: (p: Prefs) => void;
}

export const useAccount = create<AccountState>()(
  persist(
    (set) => ({
      user: null,
      addresses: [],
      prefs: { launches: true, offers: false, journal: true, orders: true },
      setUser: (user) => set({ user }),
      saveAddress: (a) =>
        set((s) => {
          const exists = s.addresses.some((x) => x.id === a.id);
          let list = exists ? s.addresses.map((x) => (x.id === a.id ? a : x)) : [...s.addresses, a];
          if (a.isDefault) list = list.map((x) => ({ ...x, isDefault: x.id === a.id }));
          else if (!list.some((x) => x.isDefault)) list = list.map((x, i) => ({ ...x, isDefault: i === 0 }));
          return { addresses: list };
        }),
      removeAddress: (id) => set((s) => ({ addresses: s.addresses.filter((x) => x.id !== id) })),
      setDefault: (id) => set((s) => ({ addresses: s.addresses.map((x) => ({ ...x, isDefault: x.id === id })) })),
      setPrefs: (prefs) => set({ prefs }),
    }),
    { name: 'mag-account' },
  ),
);

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: 'wrong' | 'exists' | 'code' | 'unavailable' | 'notFound' };
const wait = (ms = 700) => new Promise((r) => setTimeout(r, ms));
const live = () => config.showDrafts; // sample data in development only

export async function signIn(email: string, password: string): Promise<Result<User>> {
  await wait();
  if (!live()) return { ok: false, error: 'unavailable' };
  if (password.length < 8) return { ok: false, error: 'wrong' };
  return { ok: true, data: { name: email.split('@')[0].replace(/\W/g, ' '), email, phone: '501234567', marketing: true } };
}
export async function register(u: User & { password: string }): Promise<Result<User>> {
  await wait();
  if (!live()) return { ok: false, error: 'unavailable' };
  if (u.email.toLowerCase() === 'taken@example.com') return { ok: false, error: 'exists' };
  return { ok: true, data: { name: u.name, email: u.email, phone: u.phone, marketing: u.marketing } };
}
export async function sendCode(_phone: string): Promise<Result> {
  await wait(500);
  return live() ? { ok: true } : { ok: false, error: 'unavailable' };
}
/** Demo: any 6 digits except 000000 works. */
export async function verifyCode(phone: string, code: string): Promise<Result<User>> {
  await wait();
  if (!live()) return { ok: false, error: 'unavailable' };
  if (!/^\d{6}$/.test(code) || code === '000000') return { ok: false, error: 'code' };
  return { ok: true, data: { name: 'Guest', email: '', phone, marketing: false } };
}
export async function requestReset(_email: string): Promise<Result> {
  await wait();
  return { ok: true }; // always "sent", so the page never reveals which emails have accounts
}
export async function resetPassword(_password: string): Promise<Result> {
  await wait();
  return live() ? { ok: true } : { ok: false, error: 'unavailable' };
}
export async function myOrders(): Promise<AccountOrder[]> {
  await wait(300);
  return live() ? demoOrders : [];
}
/** Order lookup for tracking and returns, by order number and mobile (any format). */
export async function findOrder(id: string, phone: string): Promise<Result<AccountOrder>> {
  await wait();
  const digits = phone.replace(/\D/g, '').replace(/^(971|0)/, '');
  const o = live() ? demoOrders.find((x) => x.id.toLowerCase() === id.trim().toLowerCase() && x.phone === digits) : undefined;
  return o ? { ok: true, data: o } : { ok: false, error: 'notFound' };
}
export async function requestReturn(_orderId: string, _items: string[], _reason: string, _method: string): Promise<Result<string>> {
  await wait();
  return { ok: true, data: `RET-${Date.now().toString().slice(-6)}` };
}
export async function giftCardBalance(code: string): Promise<Result<number>> {
  await wait();
  const card = live() ? demoGiftCards[code.trim().toUpperCase()] : undefined;
  return card !== undefined ? { ok: true, data: card } : { ok: false, error: 'notFound' };
}
