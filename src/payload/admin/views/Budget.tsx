import type { AdminViewServerProps } from "payload";

import type { Money } from "@/domain/finance";
import { getExpenses, getFunding } from "@/lib/notion/queries";

import { can } from "../../access/permissions";
import {
  budgetMonths,
  channelCosts,
  summarize,
  type ChannelCost,
} from "../data/budget";
import { dataOf, fromNotion, loadMonthSheet } from "../data/notion";
import { EXPENSE_LABEL } from "../labels";
import { Bars } from "../ui/Bars";
import { Card } from "../ui/Card";
import { Intro } from "../ui/Intro";
import { Kpi } from "../ui/Kpi";
import { Empty, Pill } from "../ui/Status";
import { AdminPage, Denied } from "./AdminPage";

const MONTHS_SHOWN = 6;

const CHANNEL_LABEL: Record<ChannelCost["key"], string> = {
  meta: "فيسبوك وإنستجرام",
  tiktok: "تيك توك",
};

const monthName = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const shortMonth = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  month: "short",
  timeZone: "UTC",
});
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const asDate = (month: string) => new Date(`${month}-15T00:00:00Z`);

function egp(value: number): string {
  return `${number.format(value)} ج.م`;
}

function both({ egp: pounds, usd }: Money): string {
  if (!usd) return egp(pounds);
  return pounds
    ? `${egp(pounds)} + ${number.format(usd)} $`
    : `${number.format(usd)} $`;
}

const dollars = (usd: number) =>
  usd ? `+ ${number.format(usd)} $` : undefined;

export async function BudgetView(props: AdminViewServerProps) {
  const { req } = props.initPageResult;
  if (!can(req.user, "finance")) return <Denied {...props} title="الميزانية" />;

  const admin = req.payload.config.routes.admin;
  const loaded = await fromNotion("finance", async () => {
    const [expenses, funding] = await Promise.all([
      getExpenses(),
      getFunding(),
    ]);
    return { expenses, funding };
  });
  const finance = dataOf(loaded);

  if (!finance) {
    return (
      <AdminPage {...props}>
        <Intro
          title="الميزانية"
          source={
            loaded.state === "error"
              ? "تعذّر الاتصال بنوشن"
              : "في انتظار ربط نوشن"
          }
        />
        <Empty title="لا تتوفر بيانات مالية حاليًا">
          {can(req.user, "integrations") && (
            <a
              className="gz-btn gz-btn--ghost gz-btn--sm"
              href={`${admin}/integrations`}
            >
              ربط نوشن
            </a>
          )}
        </Empty>
      </AdminPage>
    );
  }

  const months = budgetMonths(finance.expenses, finance.funding).slice(
    0,
    MONTHS_SHOWN,
  );
  const requested = props.searchParams?.month;
  const month = months.find((key) => key === requested) ?? months[0];
  if (!month) {
    return (
      <AdminPage {...props}>
        <Intro title="الميزانية" source="من نوشن مباشرة" />
        <Empty title="لم تُسجَّل مصروفات بعد" />
      </AdminPage>
    );
  }

  const summary = summarize(month, finance.expenses, finance.funding);
  const sheet = dataOf(await loadMonthSheet(req, month));
  const bookings = sheet?.month.key === month ? sheet.bookings : null;
  const channels = channelCosts(summary, bookings);
  const trend = [...months]
    .reverse()
    .map((key) => summarize(key, finance.expenses, []).spent.egp);
  const share = (value: number) =>
    summary.spent.egp ? Math.round((value / summary.spent.egp) * 100) : 0;

  return (
    <AdminPage {...props}>
      <Intro
        title="الميزانية"
        help="الأرقام بالجنيه المصري من دفتر المصروفات والإيرادات في نوشن، والمبالغ المدفوعة بالدولار تظهر بجانبها دون تحويل."
        source="من نوشن مباشرة"
      />
      <nav className="gz-chips" aria-label="الشهر">
        {months.map((key) => (
          <a
            key={key}
            className="gz-chip"
            href={`?month=${key}`}
            aria-current={key === month || undefined}
          >
            {monthName.format(asDate(key))}
          </a>
        ))}
      </nav>

      <div className="gz-kpis">
        <Kpi
          label="الميزانية المحوّلة"
          value={number.format(summary.funded.egp)}
          note={dollars(summary.funded.usd)}
        />
        <Kpi
          label="المصروف"
          value={number.format(summary.spent.egp)}
          note={dollars(summary.spent.usd)}
          series={trend}
        />
        <Kpi
          label="المتبقي"
          value={number.format(summary.remaining.egp)}
          delta={
            summary.remaining.egp < 0
              ? { text: "تجاوز الميزانية", tone: "down" }
              : undefined
          }
          note={dollars(summary.remaining.usd)}
        />
        <Kpi
          label="مستحقات لم تُدفع"
          value={number.format(summary.pending.egp)}
          note={dollars(summary.pending.usd)}
        />
      </div>

      <div className="gz-grid">
        <Card
          title="توزيع المصروفات"
          meta={`${monthName.format(asDate(month))} · بالجنيه`}
          span={7}
        >
          {summary.categories.length ? (
            <Bars
              rows={summary.categories.map((row) => ({
                label: EXPENSE_LABEL[row.category],
                value: row.amount.egp,
                note: [
                  row.amount.egp ? `${share(row.amount.egp)}%` : "",
                  dollars(row.amount.usd),
                ]
                  .filter(Boolean)
                  .join(" · "),
              }))}
            />
          ) : (
            <Empty title="لا توجد مصروفات مسجّلة في هذا الشهر" />
          )}
        </Card>

        <Card
          title="تكلفة الحجز من الإعلانات"
          help="مصروف إعلانات المنصة مقسومًا على عدد الحجوزات المسجّلة منها في جدول حجوزات الشهر نفسه."
          span={5}
        >
          <div className="gz-list">
            {channels.map((channel) => (
              <div key={channel.key} className="gz-list-row">
                <span className="gz-grow">
                  <b>{CHANNEL_LABEL[channel.key]}</b>
                  <small>
                    {both(channel.spent)} ·{" "}
                    {channel.bookings === null
                      ? "جدول الحجوزات غير متاح"
                      : `${channel.bookings} حجز`}
                  </small>
                </span>
                <Pill
                  tone={channel.costPerBooking === null ? "neutral" : "gold"}
                >
                  {channel.costPerBooking === null
                    ? "—"
                    : `${egp(channel.costPerBooking)} للحجز`}
                </Pill>
              </div>
            ))}
          </div>
        </Card>

        <Card title="المصروف شهريًا" meta={`آخر ${months.length} شهور بالجنيه`}>
          <Bars
            rows={[...months]
              .reverse()
              .map((key, index) => ({
                label: shortMonth.format(asDate(key)),
                value: trend[index] ?? 0,
              }))}
          />
        </Card>
      </div>
    </AdminPage>
  );
}
