import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Users,
  Plus,
  Mail,
  Lock,
  BookOpen,
  ShieldCheck,
  ArrowRight,
  Check,
  X,
} from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import {
  Sprint2Storage,
  type GroupInvite,
  type ReadingGroup,
} from '@/services/sprint2Storage'

export default function GroupsPage() {
  const navigate = useNavigate()
  const { isNew } = useCurrentUser()

  const [groups, setGroups] = useState<ReadingGroup[]>(() => Sprint2Storage.getGroups())
  const [invites, setInvites] = useState<GroupInvite[]>(() => Sprint2Storage.getInvites())

  const myGroups = isNew
    ? groups.filter((g) => g.isMember && g.id !== 'leitores-de-pinheiros' && g.id !== 'entre-paginas')
    : groups.filter((g) => g.isMember)

  const restrictedGroups = groups.filter((g) => !g.isMember)
  const pendingInvites = invites.filter((inv) => inv.status === 'pending')

  const handleRespondInvite = (inviteId: string, decision: 'accepted' | 'declined') => {
    Sprint2Storage.respondInvite(inviteId, decision)
    setInvites(Sprint2Storage.getInvites())
    setGroups(Sprint2Storage.getGroups())
  }

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M5 · Meus grupos) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Grupos de leitura
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Leia em boa companhia
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            Seus grupos, convites e histórias compartilhadas em um só lugar.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Cabeçalho Meus grupos + Criar grupo */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-fg">Meus grupos · {myGroups.length}</h2>
          <Button
            fullWidth={false}
            onClick={() => navigate('/grupos/criar')}
            className="px-5 py-2.5 text-xs"
          >
            <Plus className="size-4 shrink-0" />
            <span>Criar grupo</span>
          </Button>
        </div>

        {/* Grid de grupos que participa */}
        {myGroups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line/40 bg-surface p-10 text-center">
            <Users className="mx-auto mb-3 size-10 text-muted/60" />
            <h3 className="text-base font-bold text-fg">
              Você ainda não participa de nenhum grupo
            </h3>
            <p className="mt-1 text-xs text-fg-2">
              Crie uma nova roda de leitura ou aceite um convite abaixo para acessar o acervo compartilhado.
            </p>
            <div className="mt-5 flex justify-center">
              <Button fullWidth={false} onClick={() => navigate('/grupos/criar')} className="px-5">
                <Plus className="size-4 shrink-0" />
                <span>Criar meu primeiro grupo</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {myGroups.map((group) => {
              const availableCopies = Sprint2Storage.getCopiesForGroup(group.id).length
              return (
                <article
                  key={group.id}
                  className="flex flex-col justify-between rounded-2xl border border-line/30 bg-surface p-6 shadow-sm transition hover:border-turquoise/40 hover:shadow-md"
                >
                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-turquoise/15 px-3 py-1 text-[11px] font-semibold text-turquoise">
                      {group.isAdmin ? 'Você administra' : 'Você é membro'}
                    </span>

                    <h3 className="text-xl font-bold text-fg">{group.name}</h3>
                    <p className="text-sm text-fg-2 leading-relaxed">{group.description}</p>

                    <p className="flex items-center gap-2 text-xs text-muted pt-1">
                      <Users className="size-3.5 shrink-0" />
                      <span>{group.members.length} membros</span>
                      <span>·</span>
                      <BookOpen className="size-3.5 shrink-0" />
                      <span>
                        {availableCopies}{' '}
                        {availableCopies === 1 ? 'exemplar disponível' : 'exemplares disponíveis'}
                      </span>
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-line/15 flex items-center justify-between gap-3">
                    <Link
                      to={`/grupos/${group.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-turquoise/40 bg-turquoise/10 px-4 py-2 text-xs font-semibold text-turquoise transition hover:bg-turquoise hover:text-white"
                    >
                      <span>Abrir grupo</span>
                      <ArrowRight className="size-3.5" />
                    </Link>

                    {group.isAdmin && (
                      <Link
                        to={`/grupos/${group.id}/membros`}
                        className="text-xs font-semibold text-fg-2 hover:text-turquoise transition"
                      >
                        Gerenciar membros
                      </Link>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {/* Convites recebidos */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-fg">
              Convites recebidos · {pendingInvites.length}
            </h2>
            <Link
              to="/convites/estados"
              className="text-xs font-semibold text-turquoise hover:underline"
            >
              Ver histórico e estados de convites
            </Link>
          </div>

          {pendingInvites.length === 0 ? (
            <div className="rounded-2xl border border-line/20 bg-surface/70 p-6 text-center text-xs text-muted">
              Nenhum convite pendente no momento.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingInvites.map((invite) => (
                <div
                  key={invite.id}
                  className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 shadow-sm space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-yellow">
                    <Mail className="size-4 shrink-0" />
                    <span>{invite.inviterName} convidou você</span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-fg">{invite.groupName}</h3>
                    <p className="mt-1 text-sm text-fg-2">
                      {invite.groupDescription} · {invite.groupMembersCount} membros
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <Button
                      fullWidth={false}
                      onClick={() => navigate(`/convites/${invite.id}`)}
                      className="px-4 py-2 text-xs"
                    >
                      Ver convite
                    </Button>
                    <Button
                      variant="outline"
                      fullWidth={false}
                      onClick={() => handleRespondInvite(invite.id, 'accepted')}
                      className="px-4 py-2 text-xs"
                    >
                      <Check className="size-3.5 shrink-0" />
                      <span>Aceitar</span>
                    </Button>
                    <Button
                      variant="ghost"
                      fullWidth={false}
                      onClick={() => handleRespondInvite(invite.id, 'declined')}
                      className="px-4 py-2 text-xs text-fg-2 hover:text-error"
                    >
                      <X className="size-3.5 shrink-0" />
                      <span>Recusar</span>
                    </Button>
                    <Link
                      to={`/grupos/${invite.groupId}`}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-turquoise"
                    >
                      <Lock className="size-3.5" />
                      <span>Ver página do grupo</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Outros grupos (acesso restrito) */}
        {restrictedGroups.length > 0 && pendingInvites.length === 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-fg">Outros grupos na comunidade</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {restrictedGroups.map((group) => (
                <div
                  key={group.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-line/30 bg-surface p-5"
                >
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                      <Lock className="size-3.5" />
                      <span>Acervo exclusivo para membros</span>
                    </p>
                    <h3 className="mt-1 text-base font-bold text-fg">{group.name}</h3>
                    <p className="text-xs text-fg-2">{group.description}</p>
                  </div>
                  <Link
                    to={`/grupos/${group.id}`}
                    className="shrink-0 rounded-xl border border-line/30 bg-canvas px-3.5 py-2 text-xs font-semibold text-turquoise hover:bg-turquoise/10"
                  >
                    Ver grupo
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Card Privacidade do acervo (Figma: "Uma estante feita por todos") */}
        <div className="rounded-2xl border border-turquoise/25 bg-turquoise/5 p-6 flex items-start gap-4">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-turquoise/15 text-turquoise">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-fg">Uma estante feita por todos</h3>
            <p className="mt-1 text-sm text-fg-2">
              Só membros acessam o acervo combinado. Cada exemplar continua com seu dono e sua modalidade.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
