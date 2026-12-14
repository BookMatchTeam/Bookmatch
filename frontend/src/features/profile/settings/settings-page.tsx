import {
  Bell,
  Handshake,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Shield,
  Target,
  UserRound,
} from 'lucide-react'

import { useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { useSession, useSignOutMutation } from '@/features/auth'

import { useMyProfile } from '../api/profile.queries'
import type { ProfilePreferences } from '../api/profile.types'
import { ScreenHeader } from '../components/screen-header'
import { pluralize } from '../lib/profile-format'
import { AppearanceRow } from './components/appearance-row'
import { SettingsGroup, SettingsRow } from './components/settings-group'

// Os demais ajustes aguardam suas specs; foto, nome e Sobre já usam a API.
export function SettingsPage() {
  const navigate = useNavigate()
  const user = useSession().data
  const preferences = useMyProfile().data?.preferences
  const signOutMutation = useSignOutMutation()

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pb-8">
      <ScreenHeader title="Ajustes" fallbackTo={paths.profile} />

      <div className="mt-2 flex flex-col gap-7">
        <SettingsGroup title="Perfil">
          <SettingsRow
            icon={UserRound}
            label="Foto e nome"
            value={user?.name}
            onClick={() => navigate(paths.editIdentity)}
          />
          <SettingsRow
            icon={Pencil}
            label="Sobre mim e gêneros"
            value={null}
            onClick={() => navigate(paths.editAbout)}
          />
          <SettingsRow
            icon={MapPin}
            label="Cidade e estado"
            value={user && `${user.city.name}, ${user.city.uf}`}
          />
        </SettingsGroup>

        <SettingsGroup title="Trocas e entregas">
          <SettingsRow
            icon={Target}
            label="Distância do Descobrir"
            value={preferences && `Até ${preferences.discoveryRadiusKm} km`}
          />
          <SettingsRow
            icon={Handshake}
            label="Onde posso entregar"
            value={
              preferences &&
              pluralize(preferences.deliverySpotsCount, 'lugar', 'lugares')
            }
          />
        </SettingsGroup>

        <SettingsGroup title="Preferências">
          <SettingsRow
            icon={Bell}
            label="Notificações"
            value={
              preferences &&
              (preferences.notificationsEnabled ? 'Ativadas' : 'Desativadas')
            }
          />
          <AppearanceRow />
        </SettingsGroup>

        <SettingsGroup title="Conta">
          <SettingsRow
            icon={Mail}
            label="E-mail"
            value={preferences && describeSignIn(preferences, user?.email)}
          />
          <SettingsRow icon={Lock} label="Senha" value={null} />
          <SettingsRow
            icon={Shield}
            label="Termos e privacidade"
            value={null}
          />
        </SettingsGroup>

        <div className="flex flex-col gap-2">
          <button
            className="flex min-h-14 w-full items-center gap-3 rounded-2xl border bg-card px-4 py-2.5 text-left text-base font-medium text-destructive transition-colors hover:bg-destructive/5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
            type="button"
            disabled={signOutMutation.isPending}
            onClick={() => signOutMutation.mutate()}
          >
            <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-destructive/10">
              <LogOut className="size-5" strokeWidth={1.8} aria-hidden="true" />
            </span>
            {signOutMutation.isPending ? 'Saindo…' : 'Sair da conta'}
          </button>
          {signOutMutation.isError ? (
            <p className="px-2 text-sm text-destructive" role="alert">
              Não foi possível sair. {signOutMutation.error.message}
            </p>
          ) : null}
        </div>

        <p className="text-center text-sm text-muted-foreground">
          <button
            className="rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            type="button"
          >
            Excluir minha conta
          </button>{' '}
          · versão 1.0
        </p>
      </div>
    </div>
  )
}

function describeSignIn(preferences: ProfilePreferences, email?: string) {
  if (preferences.signInMethod === 'google') return 'Conectado ao Google'

  return email ?? null
}
