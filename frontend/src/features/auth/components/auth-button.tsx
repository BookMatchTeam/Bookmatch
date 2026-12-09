import type { ButtonHTMLAttributes } from 'react'
import type { VariantProps } from 'class-variance-authority'

import { authButtonVariants } from '@/features/auth/components/auth-button-variants'
import { cn } from '@/lib/utils'

type AuthButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof authButtonVariants>

export function AuthButton({
  className,
  variant,
  size,
  ...props
}: AuthButtonProps) {
  return (
    <button
      className={cn(authButtonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
