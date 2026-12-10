import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Mail,
  Lock,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Users,
} from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { Sprint2Storage, type GroupInvite } from '@/services/sprint2Storage'

interface GroupInviteReceivedPageProps {
  showAllStates?: boolean
}

export default function GroupInviteReceivedPage({
  showAllStates = false,
}: GroupInviteReceivedPageProps) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [invite, setInvite] = useState<GroupInvite | undefined>(() => {
    const all = Sprint2Storage.getInvites()
    return all.find((inv) => inv.id === id) || all[0]
  })

  const handleDecision = (decision: 'accepted' | 'declined') => {
    if (!invite) return
    const updated = Sprint2Storage.respondInvite(invite.id, decision)
    setInvite(updated)
  }

  // Tela M5-03 · Estados do convite (Aceito, Expirado, Recusado)
  if (showAllStates || !invite || invite.status !== 'pending') {
    const status = invite?.status
    return (
      <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
        <Navbar />

        <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
              Convites de grupo
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
              Seus convites
            </h1>
            <p className="mt-2 text-sm text-fg-2 sm:text-base">
              {showAllStates
                ? 'Estados alternativos: convite aceito, expirado ou recusado.'
                : 'Acompanhe o status do seu convite para o grupo.'}
            </p>
          </div>
        </section>

        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-5">
          {/* Card ACEITO */}
          {(showAllStates || status === 'accepted') && (
            <div className="rounded-2xl border border-turquoise/30 bg-turquoise/5 p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-turquoise">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>ACEITO</span>
              </div>
              <h2 className="text-xl font-bold text-fg">Você já faz parte deste grupo</h2>
              <p className="text-sm text-fg-2">
                O convite já foi aceito. Sua participação está confirmada, sem duplicar seu cadastro.
              </p>
              <div className="pt-2">
                <Button
                  fullWidth={false}
                  onClick={() => navigate(`/grupos/${invite?.groupId || 'classicos-em-companhia'}`)}
                  className="px-5 py-2.5 text-xs"
                >
                  <span>Abrir grupo</span>
                  <ArrowRight className="size-3.5 shrink-0" />
                </Button>
              </div>
            </div>
          )}

          {/* Card EXPIRADO */}
          {(showAllStates || status === 'expired') && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-yellow">
                <Clock className="size-4 shrink-0" />
                <span>EXPIRADO</span>
              </div>
              <h2 className="text-xl font-bold text-fg">Este convite não está mais disponível</h2>
              <p className="text-sm text-fg-2">
                Peça um novo convite ao administrador para participar.
              </p>
              <div className="pt-2">
                <Button
                  variant="outline"
                  fullWidth={false}
                  onClick={() => navigate('/grupos')}
                  className="px-5 py-2.5 text-xs"
                >
                  Voltar aos grupos
                </Button>
              </div>
            </div>
          )}

          {/* Card RECUSADO */}
          {(showAllStates || status === 'declined') && (
            <div className="rounded-2xl border border-line/30 bg-surface p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
                <XCircle className="size-4 shrink-0" />
                <span>RECUSADO</span>
              </div>
              <h2 className="text-xl font-bold text-fg">Convite recusado</h2>
              <p className="text-sm text-fg-2">
                Você não entrou no grupo e o acervo continua restrito aos membros.
              </p>
              <div className="pt-2">
                <Button
                  variant="outline"
                  fullWidth={false}
                  onClick={() => navigate('/grupos')}
                  className="px-5 py-2.5 text-xs"
                >
                  Voltar aos grupos
                </Button>
              </div>
            </div>
          )}

          <div>
            <Button
              variant="ghost"
              fullWidth={false}
              onClick={() => navigate('/grupos')}
              className="px-4 text-xs"
            >
              <ArrowLeft className="size-4 shrink-0" />
              <span>Voltar para meus grupos</span>
            </Button>
          </div>
        </main>
      </div>
    )
  }

  // Tela M5-03 · Convite recebido (Pendente)
  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Convite recebido
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Uma nova leitura em companhia
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            Confira o grupo antes de aceitar o convite.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="rounded-2xl border border-line/30 bg-surface p-6 sm:p-8 shadow-sm space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-turquoise/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-turquoise">
            <Mail className="size-3.5" />
            <span>CONVITE DE GRUPO</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-fg">{invite.groupName}</h2>
            <p className="text-sm font-semibold text-fg">
              {invite.inviterName} convidou você para participar.
            </p>
            <p className="text-sm text-fg-2 leading-relaxed">{invite.groupDescription}</p>
            <p className="flex items-center gap-1.5 text-xs text-muted pt-1">
              <Users className="size-3.5" />
              <span>{invite.groupMembersCount} membros participantes</span>
            </p>
          </div>

          {/* Aviso de acesso após aceite */}
          <div className="rounded-xl border border-line/25 bg-canvas/80 p-4 flex items-start gap-3">
            <Lock className="size-5 text-turquoise shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-fg">O acervo é exclusivo para membros</p>
              <p className="mt-0.5 text-xs text-fg-2">
                Aceite o convite para visualizar os exemplares disponíveis do grupo.
              </p>
            </div>
          </div>

          {/* Decisão */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              fullWidth={false}
              onClick={() => handleDecision('accepted')}
              className="px-6"
            >
              Aceitar convite
            </Button>
            <Button
              variant="outline"
              fullWidth={false}
              onClick={() => handleDecision('declined')}
              className="px-6"
            >
              Recusar convite
            </Button>
          </div>
        </div>

        <div>
          <Button
            variant="outline"
            fullWidth={false}
            onClick={() => navigate('/grupos')}
            className="px-5"
          >
            <ArrowLeft className="size-4 shrink-0" />
            <span>Voltar para meus grupos</span>
          </Button>
        </div>
      </main>
    </div>
  )
}
