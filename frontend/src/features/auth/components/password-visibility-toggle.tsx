import { Eye, EyeOff } from 'lucide-react'

/** Botão do olho dentro de um campo de senha `comfortable` (52px). */
export function PasswordVisibilityToggle({
  visible,
  onToggle,
  disabled,
}: {
  visible: boolean
  onToggle: () => void
  disabled?: boolean
}) {
  return (
    <button
      className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-[10px] text-auth-muted transition hover:text-auth-accent focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-auth-focus"
      type="button"
      onClick={onToggle}
      aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
      aria-pressed={visible}
      disabled={disabled}
    >
      {visible ? (
        <EyeOff aria-hidden="true" className="size-5" />
      ) : (
        <Eye aria-hidden="true" className="size-5" />
      )}
    </button>
  )
}
