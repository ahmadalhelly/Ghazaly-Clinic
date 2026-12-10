import type { Role } from '@/payload-types'

import { createInvite, stopInvite } from '../actions/invites'
import type { InviteRow, InviteState } from '../data/invites'
import { formatDateTime } from '../labels'
import { Card } from '../ui/Card'
import { Empty, Pill, type Tone } from '../ui/Status'
import { ConfirmButton } from './ConfirmButton'
import { CopyLink } from './CopyLink'

const STATE: Record<InviteState, { label: string; tone: Tone }> = {
  open: { label: 'شغالة', tone: 'ok' },
  stopped: { label: 'متوقفة', tone: 'neutral' },
  expired: { label: 'انتهت', tone: 'warn' },
  full: { label: 'اكتملت', tone: 'info' },
}

const NOTICE: Record<string, string> = {
  created: 'الدعوة جاهزة. انسخ الرابط وابعته للشخص.',
  invalid: 'اكتب اسم للدعوة واختار دور.',
  role: 'الدور ده فيه صلاحيات إنت معندكش، فالمالك بس اللي يقدر يعمل دعوة بيه.',
}

function usage(invite: InviteRow): string {
  return invite.maxUses ? `${invite.uses} من ${invite.maxUses}` : `${invite.uses} · من غير حد`
}

type Props = { invites: InviteRow[]; roles: Role[]; notice?: string }

export function InvitesCard({ invites, roles, notice }: Props) {
  const message = notice ? NOTICE[notice] : undefined
  return (
    <Card id="invites" title="روابط الدعوة" help="ابعت الرابط للشخص، وهو يعمل حسابه بنفسه بالدور اللي اخترته. تقدر توقف أي رابط في أي وقت.">
      {message && (
        <p className="gz-notice" role="status">
          {message}
        </p>
      )}
      {roles.length === 0 ? (
        <p className="gz-muted">اعمل دور الأول عشان تقدر تعمل دعوة.</p>
      ) : (
        <form action={createInvite} className="gz-form">
          <label>
            الدعوة لمين
            <input name="label" required minLength={2} maxLength={80} placeholder="سكرتارية فرع طنطا" />
          </label>
          <label>
            الدور
            <select name="role" required defaultValue="">
              <option value="" disabled>
                اختار
              </option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            كام مرة (فاضي = من غير حد)
            <input name="maxUses" type="number" min={1} max={100} inputMode="numeric" />
          </label>
          <label>
            تنتهي بعد كام يوم (فاضي = لا)
            <input name="days" type="number" min={1} max={90} inputMode="numeric" defaultValue={7} />
          </label>
          <button className="gz-btn gz-btn--book" type="submit">
            اعمل رابط
          </button>
        </form>
      )}
      {invites.length === 0 ? (
        <Empty title="لسه مفيش دعوات" />
      ) : (
        <div className="gz-list">
          {invites.map((invite) => (
            <div key={invite.id} className="gz-list-row">
              <span className="gz-grow">
                <b>{invite.label}</b>
                <small>
                  {invite.roleName} · اتستخدمت {usage(invite)}
                  {invite.expiresAt && ` · تنتهي ${formatDateTime(invite.expiresAt)}`}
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
