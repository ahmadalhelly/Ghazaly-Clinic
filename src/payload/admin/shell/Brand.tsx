import logoBlack from '../assets/logo-black.webp'
import logoWhite from '../assets/logo-white.webp'
import { SystemTheme } from './SystemTheme'

export function Logo({ className }: { className?: string }) {
  return (
    <span className={`gz-logo ${className ?? ''}`}>
      <img className="gz-only-light" src={logoBlack.src} alt="عيادات الغزالي" width={logoBlack.width} height={logoBlack.height} />
      <img className="gz-only-dark" src={logoWhite.src} alt="" width={logoWhite.width} height={logoWhite.height} />
    </span>
  )
}

export function Brand({ href }: { href: string }) {
  return (
    <a className="gz-brand" href={href}>
      <Logo />
      <span>
        <b>لوحة التحكم</b>
        <small lang="en">Be Natural, Be True</small>
      </span>
    </a>
  )
}

export function LoginLogo() {
  return (
    <div className="gz-login-brand">
      <SystemTheme />
      <Logo />
      <b>عيادات الغزالي</b>
      <small lang="en">Be Natural, Be True</small>
    </div>
  )
}

export function HeaderIcon() {
  return <Logo className="gz-logo--sm" />
}
