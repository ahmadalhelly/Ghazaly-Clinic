import { describe, expect, it } from "vitest";

import type { Booking } from "@/domain/booking";
import type { Expense, Funding } from "@/domain/finance";
import { toExpense, toFunding } from "@/lib/notion/mappers";
import type { NotionPage } from "@/lib/notion/read-property";
import { isReportsOnly } from "@/payload/access/permissions";
import {
  budgetMonths,
  channelCosts,
  summarize,
} from "@/payload/admin/data/budget";
import { buildNav } from "@/payload/admin/shell/nav-model";

function row(
  properties: NotionPage["properties"],
  created = "2026-11-10T10:00:00.000Z",
): NotionPage {
  return { id: "row", created_time: created, properties };
}

const select = (name: string) => ({ type: "select", select: { name } });
const number = (value: number) => ({ type: "number", number: value });
const date = (start: string) => ({ type: "date", date: { start, end: null } });

describe("finance mappers", () => {
  it("reads an ad payment with its category and status", () => {
    const expense = toExpense(
      row({
        Month: select("Nov"),
        Platform: select("Facebook"),
        "Value 🇪🇬": number(3000),
        Status: select("Paid ✅"),
        "Payment Date": date("2026-11-28"),
      }),
    );
    expect(expense).toMatchObject({
      month: "2026-11",
      category: "facebookAds",
      amount: { egp: 3000, usd: 0 },
      isPaid: true,
    });
  });

  it("keeps a salary paid early next month in the month it is labelled with", () => {
    expect(
      toExpense(
        row({ Month: select("Oct"), "Payment Date": date("2026-11-01") }),
      ).month,
    ).toBe("2026-10");
    expect(
      toExpense(
        row({ Month: select("Dec"), "Payment Date": date("2027-01-03") }),
      ).month,
    ).toBe("2026-12");
  });

  it('falls back to the creation month and an "other" category', () => {
    expect(toExpense(row({ Platform: select("Printing") }))).toMatchObject({
      month: "2026-11",
      category: "other",
      isPaid: false,
    });
  });

  it("marks carried-over balances on funding rows", () => {
    const funding = toFunding(
      row({
        Month: select("Nov"),
        "Value 🇺🇸": number(200),
        "Balance? 🧾": select("رصيد مرحل"),
      }),
    );
    expect(funding).toMatchObject({
      month: "2026-11",
      amount: { egp: 0, usd: 200 },
      isCarriedOver: true,
    });
  });
});

const expense = (
  month: string,
  category: Expense["category"],
  egp: number,
  isPaid = true,
): Expense => ({
  notionPageId: `${month}-${category}-${egp}`,
  month,
  category,
  amount: { egp, usd: 0 },
  isPaid,
});

const funding = (month: string, egp: number): Funding => ({
  notionPageId: month,
  month,
  amount: { egp, usd: 0 },
  isCarriedOver: false,
});

const booking = (source: Booking["source"]) => ({ source }) as Booking;

describe("budget summary", () => {
  const expenses = [
    expense("2026-11", "facebookAds", 6000),
    expense("2026-11", "instagramAds", 2000),
    expense("2026-11", "moderation", 4000, false),
    expense("2026-11", "tiktokAds", 1000),
    expense("2026-10", "facebookAds", 5000),
  ];

  it("lists months newest first", () => {
    expect(budgetMonths(expenses, [funding("2026-12", 1)])).toEqual([
      "2026-12",
      "2026-11",
      "2026-10",
    ]);
  });

  it("totals a month and ranks where the money went", () => {
    const summary = summarize("2026-11", expenses, [funding("2026-11", 15000)]);
    expect(summary.spent.egp).toBe(13000);
    expect(summary.pending.egp).toBe(4000);
    expect(summary.remaining.egp).toBe(2000);
    expect(summary.categories.map((item) => item.category)).toEqual([
      "facebookAds",
      "moderation",
      "instagramAds",
      "tiktokAds",
    ]);
  });

  it("divides each ad channel by the bookings it brought", () => {
    const summary = summarize("2026-11", expenses, []);
    const costs = channelCosts(summary, [
      booking("facebook"),
      booking("instagram"),
      booking("messenger"),
      booking("whatsapp"),
    ]);
    expect(costs).toEqual([
      {
        key: "meta",
        spent: { egp: 8000, usd: 0 },
        bookings: 3,
        costPerBooking: 2667,
      },
      {
        key: "tiktok",
        spent: { egp: 1000, usd: 0 },
        bookings: 0,
        costPerBooking: null,
      },
    ]);
    expect(channelCosts(summary, null)[0]).toMatchObject({
      bookings: null,
      costPerBooking: null,
    });
  });
});

describe("reports-only account", () => {
  const doctor = {
    collection: "users",
    isOwner: false,
    role: { permissions: ["finance"] },
  } as never;
  const manager = {
    collection: "users",
    isOwner: false,
    role: { permissions: ["bookings", "finance"] },
  } as never;

  it("sees only the reports and the budget", () => {
    expect(isReportsOnly(doctor)).toBe(true);
    expect(isReportsOnly(manager)).toBe(false);
    const nav = buildNav({
      adminRoute: "/admin",
      permissions: { collections: {}, globals: {} } as never,
      user: doctor,
    });
    expect(nav.flatMap((hub) => hub.tabs.map((tab) => tab.href))).toEqual([
      "/admin/reports",
      "/admin/budget",
    ]);
  });
});
