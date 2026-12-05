export type ExpenseCategory =
  | "facebookAds"
  | "instagramAds"
  | "tiktokAds"
  | "moderation"
  | "videoEditing"
  | "commission"
  | "bonus"
  | "automation"
  | "operations"
  | "other";

export type Money = { egp: number; usd: number };

export type Expense = {
  notionPageId: string;
  month: string;
  category: ExpenseCategory;
  amount: Money;
  isPaid: boolean;
};

export type Funding = {
  notionPageId: string;
  month: string;
  amount: Money;
  isCarriedOver: boolean;
};

export const AD_CATEGORIES = [
  "facebookAds",
  "instagramAds",
  "tiktokAds",
] as const satisfies readonly ExpenseCategory[];
