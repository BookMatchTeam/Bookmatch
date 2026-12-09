import { AuthThemeToggle } from '@/features/auth/components/auth-theme-toggle'

export function SignInHeader() {
  return (
    <header className="flex items-center justify-between px-6 py-3">
      <img
        className="block h-14 w-[69px]"
        src="/brand/bookmatch-full-logo.svg"
        width="69"
        height="56"
        alt="BookMatch"
      />
      <AuthThemeToggle className="size-11 border-auth-divider bg-auth-card [&_svg]:size-[18px]" />
    </header>
  )
}
