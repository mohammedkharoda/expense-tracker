import { CreditCard, Landmark, PiggyBank, WalletCards } from "lucide-react";

export const accounts = [
  { id: "acc-bank", name: "Primary Bank", type: "Bank", balance: 0, icon: Landmark },
  { id: "acc-card", name: "Credit Card", type: "Card", balance: 0, icon: CreditCard },
  { id: "acc-cash", name: "Cash Wallet", type: "Cash", balance: 0, icon: WalletCards },
  { id: "acc-save", name: "Savings Pot", type: "Savings", balance: 0, icon: PiggyBank },
];

export const budgets: { name: string; spent: number; limit: number; accent: string }[] = [];

export const recurring: { name: string; due: string; amount: number; icon: typeof Landmark }[] = [];
