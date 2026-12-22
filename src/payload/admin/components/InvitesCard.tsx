import { toCairoDate } from '@/lib/dates'
import type { Role } from '@/payload-types'

import { createInvite, stopInvite } from '../actions/invites'
import type { InviteRow, InviteState } from '../data/invites'
import { formatAccessEnd, formatDateTime } from '../labels'
import { Card } from '../ui/Card'
import { Empty, Pill, type Tone } from '../ui/Status'
import { ConfirmButton } from './ConfirmButton'
import { CopyLink } from './CopyLink'
import { DateField } from './DateField'
import { Select } from '../ui/Select'

const STATE: Record<InviteState, { label: string; tone: Tone }> = {
  open: { label: 'شغالة', tone: 'ok' },
  stopped: { label: 'متوقفة', tone: 'neutral' },
  expired: { label: 'انتهت', tone: 'warn' },
  full: { label: 'اكتملت', tone: 'info' },
}

const NOTICE: Record<string, string> = {
  created: 'الدعوة جاهزة. انسخ الرابط وابعته للشخص.',
  invalid: 'اكتب اسم للدعوة واختار دور، ولو الحساب مؤقت اختار يوم لسه ما عدّاش.',
  role: 'الدور ده فيه صلاحيات إنت معندكش، فالمالك بس اللي يقدر يعمل دعوة بيه.',
}

function usage(invite: InviteRow): string {
  return invite.maxUses ? `${invite.uses} من ${invite.maxUses}` : `${invite.uses} · من غير حد`
}

type Props = { invites: InviteRow[]; roles: Role[]; notice?: string }

export function InvitesCard({ invites, roles, notice }: Props) {
  const message = notice ? NOTICE[notice] : undefined
  return (
    <Card
      id="invites"
      title="روابط الدعوة"
      help="ابعت الرابط للشخص، وهو يعمل حسابه بنفسه بالدور اللي اخترته. لو عاوزه مؤقت، حدد آخر يوم للحساب وهو بيتقفل لوحده بعدها. تقدر توقف أي رابط في أي وقت."
    >
      {message && (
        <p className="gz-notice" role="status">
          {message}
        </p>
      )}
      {roles.length === 0 ? (
        <p className="gz-muted">اعمل دور الأول عشان تقدر تعمل دعوة.</p>
      ) : (
        <form action={createInvite} className="gz-form gz-form--stack">
          <label>
            الدعوة لمين
            <input name="label" required minLength={2} maxLength={80} placeholder="سكرتارية فرع طنطا" />
          </label>
          <label>
            الدور
            <Select
              name="role"
              required
              placeholder="اختار"
              title="الدور"
              options={roles.map((role) => ({ value: String(role.id), label: role.name }))}
            />
          </label>
          <label>
            كام مرة (فاضي = من غير حد)
            <input name="maxUses" type="number" min={1} max={100} inputMode="numeric" />
          </label>
          <label>
            الرابط ينتهي بعد كام يوم (فاضي = لا)
            <input name="days" type="number" min={1} max={90} inputMode="numeric" defaultValue={7} />
          </label>
          <DateField label="آخر يوم للحساب (فاضي = دائم)" name="until" min={toCairoDate(new Date())} placeholder="دائم" />
          <button className="gz-btn gz-btn--book" type="submit">
            اعمل رابط
          </button>
        </form>
      )}
      {invites.length === 0 ? (
        <Empty title="لسه مفيش دعوات" />
      ) : (
        <div className="gz-list gz-list--stack">
          {invites.map((invite) => (
            <div key={invite.id} className="gz-list-row">
              <span className="gz-grow">
                <b>{invite.label}</b>
                <small>
                  {invite.roleName} · اتستخدمت {usage(invite)}
                  {invite.expiresAt && ` · الرابط ينتهي ${formatDateTime(invite.expiresAt)}`}
                  {invite.accessUntil && ` · حساب مؤقت، ${formatAccessEnd(invite.accessUntil)}`}
                  {invite.members.length > 0 && ` · ${invite.members.join('، ')}`}
                </small>
              </span>
              <Pill tone={STATE[invite.state].tone}>{STATE[invite.state].label}</Pill>
              {invite.state === 'open' && invite.link && <CopyLink link={invite.link} />}
              {invite.state === 'open' && (
                <form action={stopInvite}>
                  <input type="hidden" name="id" value={invite.id} />
                  <ConfirmButton className="gz-btn gz-btn--ghost gz-btn--sm" confirmLabel="متأكد؟">
                    وقّف
                  </ConfirmButton>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
