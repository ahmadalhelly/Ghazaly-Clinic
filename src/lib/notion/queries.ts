import { collectPaginatedAPI } from "@notionhq/client";
import { unstable_cache } from "next/cache";

import type { BranchSchedule } from "@/domain/branch";
import type { Booking, BookingChoices } from "@/domain/booking";
import type { Closure } from "@/domain/closure";
import type { Expense, Funding } from "@/domain/finance";
import type { ProcedurePrice } from "@/domain/procedure";
import { getEnv } from "@/lib/env";

import { dataSourceOf, notion, queryAll, retrievePageIn } from "./client";
import {
  toBooking,
  toBookingChoices,
  toBranchSchedule,
  toClosure,
  toExpense,
  toFunding,
  toProcedurePrice,
} from "./mappers";

export const NOTION_TAGS = {
  schedule: "notion:schedule",
  closures: "notion:closures",
  prices: "notion:prices",
  bookings: "notion:bookings",
} as const;

export const getSchedules = unstable_cache(
  async (): Promise<BranchSchedule[]> => {
    const pages = await queryAll(getEnv().NOTION_SCHEDULE_DATA_SOURCE_ID);
    return pages.flatMap((page) => toBranchSchedule(page) ?? []);
  },
  ["notion-schedules"],
  { tags: [NOTION_TAGS.schedule], revalidate: 3600 },
);

export const getClosures = unstable_cache(
  async (): Promise<Closure[]> => {
    const pages = await queryAll(getEnv().NOTION_CLOSURES_DATA_SOURCE_ID, {
      sorts: [{ property: "الفترة", direction: "ascending" }],
    });
    return pages.flatMap((page) => toClosure(page) ?? []);
  },
  ["notion-closures"],
  { tags: [NOTION_TAGS.closures], revalidate: 3600 },
);

export const getProcedurePrices = unstable_cache(
  async (): Promise<ProcedurePrice[]> => {
    const pages = await queryAll(getEnv().NOTION_PRICES_DATA_SOURCE_ID);
    return pages.flatMap((page) => toProcedurePrice(page) ?? []);
  },
  ["notion-prices"],
  { tags: [NOTION_TAGS.prices], revalidate: 3600 },
);

// Bookings are staff data: never cached, and the data source changes every month,
// so the caller passes the id stored in the dashboard settings.
export async function getBookings(dataSourceId: string): Promise<Booking[]> {
  const pages = await queryAll(dataSourceId, {
    sorts: [{ property: "تاريخ الفحص", direction: "ascending" }],
  });
  return pages.map(toBooking);
}

export async function getBooking(
  pageId: string,
  dataSourceId: string,
): Promise<Booking | null> {
  const page = await retrievePageIn(pageId, dataSourceId);
  return page ? toBooking(page) : null;
}

// The option lists come from the sheet itself, so a choice added in Notion shows in the panel right away.
export async function getBookingChoices(
  dataSourceId: string,
): Promise<BookingChoices> {
  const source = await (
    await notion()
  ).dataSources.retrieve({ data_source_id: await dataSourceOf(dataSourceId) });
  return toBookingChoices(
    source.properties as Parameters<typeof toBookingChoices>[0],
  );
}

const PEOPLE_KEY = Symbol.for("ghazaly.notion.people");
const PEOPLE_TTL_MS = 10 * 60_000;

type PeopleCache = { at: number; byEmail: Map<string, string> };

// Needs the integration's "read user information including email" capability; without it nobody is matched.
export async function notionUserIdByEmail(
  email: string,
): Promise<string | null> {
  const scope = globalThis as typeof globalThis & {
    [PEOPLE_KEY]?: PeopleCache;
  };
  let cache = scope[PEOPLE_KEY];
  if (!cache || Date.now() - cache.at > PEOPLE_TTL_MS) {
    const client = await notion();
    const people = await collectPaginatedAPI(client.users.list, {}).catch(
      () => [],
    );
    const byEmail = new Map<string, string>();
    for (const user of people) {
      if (user.type === "person" && user.person.email)
        byEmail.set(user.person.email.toLowerCase(), user.id);
    }
    cache = { at: Date.now(), byEmail };
    scope[PEOPLE_KEY] = cache;
  }
  return cache.byEmail.get(email.toLowerCase()) ?? null;
}

// Finance rows are read fresh like bookings: they are private and edited by hand during the month.
export async function getExpenses(): Promise<Expense[]> {
  return (await queryAll(getEnv().NOTION_EXPENSES_DATA_SOURCE_ID)).map(
    toExpense,
  );
}

export async function getFunding(): Promise<Funding[]> {
  return (await queryAll(getEnv().NOTION_FUNDING_DATA_SOURCE_ID)).map(
    toFunding,
  );
}
