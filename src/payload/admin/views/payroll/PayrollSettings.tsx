import type { Payroll } from '@/payload-types'

import { EditField, EditSegment, EditToggle } from '../../edit/fields'
import { EditList } from '../../edit/EditList'
import { EditScope } from '../../edit/EditScope'
import { Card } from '../../ui/Card'

const slug = 'payroll'

type Person = { value: number; label: string }

const idOf = (ref: number | { id: number }) => (typeof ref === 'object' ? ref.id : ref)

export function PayrollSettings({ settings, people }: { settings: Payroll; people: Person[] }) {
  return (
    <EditScope>
      <div className="gz-grid">
        <Card
          title="شرايح الكوميشن"
          help="كل حالة بتتحسب بسعر الشريحة اللي وقعت فيها. مثلًا من 1 بـ 350 ومن 4 بـ 550: أول 3 حالات بـ 350 والرابعة بـ 550."
          span={6}
        >
          <EditList
            slug={slug}
            path="tiers"
            rows={(settings.tiers ?? []).map((tier) => ({ id: tier.id, from: tier.from, price: tier.price }))}
            columns={[
              { name: 'from', kind: 'number', label: 'من حالة رقم', width: 120 },
              { name: 'price', kind: 'number', label: 'سعر الحالة (ج.م)' },
            ]}
            blank={{ from: null, price: null }}
            addLabel="شريحة جديدة"
          />
        </Card>

        <Card
          title="حالات الشير والريفيرال"
          help="حالات الشير هي اللي جاية من الكول سنتر، ودي بتاعة الفريق كله. «حالة لكل واحدة» يعني كل واحدة تاخد الحالة كاملة فوق حالاتها، وباقي الاختيارات بتقسم قيمتها بالتساوي. ده الاختيار العام لكل الشهور، وكل شهر تقدر تغيّره لوحده من كارت «حساب حالات الشير» فوق. الريفيرال بيتعرف من خانة «نوع الحالة» في نوشن وليه سعر ثابت."
          span={6}
        >
          <div className="gz-fields gz-fields--stack">
            <EditToggle slug={slug} path="sharedCases" label="احسب حالات الشير" checked={settings.sharedCases !== false} />
            <EditSegment
              slug={slug}
              path="callCenterSplit"
              label="حساب حالات الشير (الاختيار العام)"
              value={settings.callCenterSplit}
              grid
              options={[
                { value: 'own', label: 'حسب شريحتها' },
                { value: 'each', label: 'حالة لكل واحدة' },
                { value: 'higher', label: 'شريحة الأعلى' },
                { value: 'lower', label: 'شريحة الأقل' },
              ]}
            />
            <EditField
              slug={slug}
              path="referralCaseType"
              label="نوع حالة الريفيرال في نوشن"
              value={settings.referralCaseType}
              maxLength={100}
              placeholder="Referral"
            />
            <EditField
              slug={slug}
              path="referralPrice"
              kind="number"
              label="سعر حالة الريفيرال (ج.م)"
              value={settings.referralPrice}
              min={0}
              max={10_000_000}
            />
          </div>
        </Card>

        <Card
          title="فريق الكوميشن"
          help="اختار الحساب، واكتب اسمه زي ما هو في نوشن («Followed-up By»، ولو بوت «Registered By»)، ومرتبه الأساسي، ورقم الواتساب لو عايز توصله رسالة آخر الشهر."
          span={12}
        >
          <EditList
            slug={slug}
            path="members"
            rows={(settings.members ?? []).map((row) => ({
              id: row.id,
              user: idOf(row.user),
              notionName: row.notionName ?? '',
              baseSalary: row.baseSalary ?? null,
              whatsapp: row.whatsapp ?? '',
            }))}
            columns={[
              { name: 'user', kind: 'choice', label: 'الحساب', options: people },
              { name: 'notionName', kind: 'text', label: 'اسمه في نوشن', dir: 'ltr' },
              { name: 'baseSalary', kind: 'number', label: 'المرتب', width: 110 },
              { name: 'whatsapp', kind: 'text', label: 'واتساب', dir: 'ltr', width: 150 },
            ]}
            blank={{ user: null, notionName: '', baseSalary: null, whatsapp: '' }}
            addLabel="ضيف حد للفريق"
            wrap
          />
        </Card>

        <Card
          title="كشف الفريق"
          help="اللي هيشوفه كل مودريتور في كشفه. السطر المقفول فلوسه بتتجمع في سطر «إضافات تانية» عشان الإجمالي يفضل صح."
          span={6}
        >
          <EditToggle slug={slug} path="statement.callCenter" label="نصيبهم من حالات الشير" checked={settings.statement?.callCenter !== false} />
          <EditToggle slug={slug} path="statement.referral" label="حالات الريفيرال" checked={settings.statement?.referral !== false} />
          <EditToggle slug={slug} path="statement.bonus" label="المكافأة" checked={settings.statement?.bonus !== false} />
          <EditToggle slug={slug} path="statement.gift" label="الهدية" checked={settings.statement?.gift !== false} />
          <EditToggle slug={slug} path="statement.eid" label="العيدية" checked={settings.statement?.eid !== false} />
        </Card>

        <Card title="التشجيع" span={6}>
          <EditToggle
            slug={slug}
            path="cheers"
            label="لوحة الشرف والاحتفالات"
            help="لوحة الشرف في الرئيسية لكل الفريق من غير أرقام فلوس، والشريط المتثبت، وكلمتين الصبح، والاحتفال أول ما المودريتور تفتح اللوحة."
            checked={settings.cheers !== false}
          />
        </Card>
      </div>
    </EditScope>
  )
}
