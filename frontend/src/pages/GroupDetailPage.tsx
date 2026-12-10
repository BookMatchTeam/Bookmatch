import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Users,
  BookOpen,
  UserPlus,
  Search,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  ArrowLeft,
  MapPin,
  Info,
} from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import {
  Sprint2Storage,
  type BookModality,
  type GroupMember,
  type ReadingGroup,
} from '@/services/sprint2Storage'

interface GroupDetailPageProps {
  initialTab?: 'acervo' | 'membros'
}

export default function GroupDetailPage({ initialTab = 'acervo' }: GroupDetailPageProps) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [group, setGroup] = useState<ReadingGroup | undefined>(() =>
    Sprint2Storage.getGroupById(id || 'leitores-de-pinheiros')
  )
  const [activeTab, setActiveTab] = useState<'acervo' | 'membros'>(initialTab)
  const [searchTerm, setSearchTerm] = useState('')
  const [modalityFilter, setModalityFilter] = useState<'Todas' | BookModality>('Todas')
  const [memberToRemove, setMemberToRemove] = useState<GroupMember | null>(null)

  const pendingInvite = useMemo(() => {
    if (!group) return undefined
    return Sprint2Storage.getInvites().find(
      (inv) => inv.groupId === group.id && inv.status === 'pending'
    )
  }, [group])

  const groupCopies = useMemo(() => {
    if (!group || !group.isMember) return []
    const all = Sprint2Storage.getCopiesForGroup(group.id)
    const q = searchTerm.trim().toLowerCase()
    return all.filter((copy) => {
      const matchesMod = modalityFilter === 'Todas' || copy.modality === modalityFilter
      const matchesQ =
        !q ||
        copy.title.toLowerCase().includes(q) ||
        copy.author.toLowerCase().includes(q)
      return matchesMod && matchesQ
    })
  }, [group, searchTerm, modalityFilter])

  const handleConfirmRemoval = () => {
    if (!group || !memberToRemove) return
    const updated = Sprint2Storage.removeMember(group.id, memberToRemove.id)
    setGroup(updated)
    setMemberToRemove(null)
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-canvas text-fg">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold">Grupo não encontrado</h1>
          <Button
            fullWidth={false}
            onClick={() => navigate('/grupos')}
            className="mt-6 px-6"
          >
            Voltar aos grupos
          </Button>
        </main>
      </div>
    )
  }

  // Tela M5-05 · Acervo restrito (quando usuário não é membro)
  if (!group.isMember) {
    return (
      <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
        <Navbar />

        <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
              Acervo do grupo
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
              {group.name}
            </h1>
            <p className="mt-2 text-sm text-fg-2 sm:text-base">{group.description}</p>
          </div>
        </section>

        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
          {/* Sobre o grupo */}
          <div className="rounded-2xl border border-line/30 bg-surface p-6 shadow-sm space-y-2">
            <h2 className="text-lg font-bold text-fg">Grandes histórias, novas conversas</h2>
            <p className="text-sm text-fg-2">{group.longDescription}</p>
            <p className="text-xs text-muted pt-1">
              {group.members.length} membros · {group.city}
            </p>
          </div>

          {/* Card Acervo exclusivo de membros */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/5 px-6 py-14 text-center shadow-sm space-y-3">
            <div className="grid size-14 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-yellow">
              <Lock className="size-7" />
            </div>
            <h2 className="text-xl font-bold text-fg">
              Este acervo é exclusivo para membros
            </h2>
            <p className="text-sm font-medium text-fg">
              Você ainda não participa deste grupo.
            </p>
            <p className="max-w-md text-sm text-fg-2">
              Aceite seu convite para visualizar os exemplares disponíveis.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              {pendingInvite && (
                <Button
                  fullWidth={false}
                  onClick={() => navigate(`/convites/${pendingInvite.id}`)}
                  className="px-5"
                >
                  Ver convite
                </Button>
              )}
              <Button
                variant="outline"
                fullWidth={false}
                onClick={() => navigate('/grupos')}
                className="px-5"
              >
                Voltar aos grupos
              </Button>
            </div>
          </div>

          <p className="text-center text-xs text-muted">
            Nenhum título, exemplar ou proprietário do acervo é exibido antes de entrar no grupo.
          </p>
        </main>
      </div>
    )
  }

  // Tela M5-04 · Confirmar remoção (quando administrador clica em Remover um membro)
  if (memberToRemove) {
    const firstName = memberToRemove.name.split(' ')[0]
    return (
      <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
        <Navbar />

        <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
              Gestão de membros
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
              Gerenciar participação
            </h1>
            <p className="mt-2 text-sm text-fg-2 sm:text-base">
              {group.name} · Confirmação de remoção.
            </p>
          </div>
        </section>

        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
          <div className="rounded-2xl border border-error/30 bg-surface p-6 sm:p-8 shadow-sm space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-error">
              <ShieldAlert className="size-4" />
              <span>ADMINISTRAÇÃO DO GRUPO</span>
            </span>

            <h2 className="text-2xl font-bold text-fg">
              Remover {memberToRemove.name} do grupo?
            </h2>

            <p className="text-sm font-medium text-fg">
              {firstName} deixará de fazer parte de {group.name}.
            </p>
            <p className="text-sm text-fg-2 leading-relaxed">
              Perderá acesso ao acervo combinado. Seus exemplares também deixarão de aparecer no acervo do grupo.
            </p>
            <p className="text-sm text-fg-2">
              A biblioteca pessoal de {firstName} não será alterada.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-4">
              <Button
                variant="outline"
                fullWidth={false}
                onClick={() => setMemberToRemove(null)}
                className="px-5"
              >
                Cancelar
              </Button>
              <button
                type="button"
                onClick={handleConfirmRemoval}
                className="inline-flex items-center justify-center gap-2 rounded-btn bg-error px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-error/90 cursor-pointer"
              >
                <Trash2 className="size-4 shrink-0" />
                <span>Remover membro</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-line/25 bg-canvas/70 p-5">
            <p className="text-sm font-bold text-turquoise">
              Somente administradores podem remover membros.
            </p>
            <p className="mt-1 text-xs text-fg-2">
              A remoção é solicitada a partir da lista de membros do grupo.
            </p>
          </div>
        </main>
      </div>
    )
  }

  const totalCopiesCount = Sprint2Storage.getCopiesForGroup(group.id).length

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M5-05 / M5-04) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            {activeTab === 'membros' ? 'Gestão de membros' : 'Acervo do grupo'}
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            {activeTab === 'membros' ? 'Quem lê com você' : group.name}
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            {activeTab === 'membros'
              ? `${group.name} · Administração de membros.`
              : group.description}
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Cabeçalho de ações e papel no grupo */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line/30 bg-surface p-5 shadow-sm">
          <div>
            <p className="text-sm font-bold text-turquoise">
              {group.isAdmin ? 'Você é administrador(a)' : 'Você é membro'}
            </p>
            <p className="text-xs text-fg-2">
              {group.members.length} membros · {group.city}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {group.isAdmin && (
              <Button
                fullWidth={false}
                onClick={() => navigate(`/grupos/${group.id}/convidar`)}
                className="px-4 py-2 text-xs"
              >
                <UserPlus className="size-3.5 shrink-0" />
                <span>Convidar pessoas</span>
              </Button>
            )}
            <Button
              variant="outline"
              fullWidth={false}
              onClick={() => setActiveTab(activeTab === 'membros' ? 'acervo' : 'membros')}
              className="px-4 py-2 text-xs"
            >
              {activeTab === 'membros' ? (
                <>
                  <BookOpen className="size-3.5 shrink-0" />
                  <span>Voltar ao acervo</span>
                </>
              ) : (
                <>
                  <Users className="size-3.5 shrink-0" />
                  <span>Gerenciar membros</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Navegação de abas (Acervo / Membros) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('acervo')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'acervo'
                ? 'bg-turquoise text-white shadow-sm'
                : 'border border-line/30 bg-surface text-fg-2 hover:border-turquoise/40 hover:text-fg'
            }`}
          >
            Acervo · {totalCopiesCount}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('membros')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'membros'
                ? 'bg-turquoise text-white shadow-sm'
                : 'border border-line/30 bg-surface text-fg-2 hover:border-turquoise/40 hover:text-fg'
            }`}
          >
            Membros · {group.members.length}
          </button>
        </div>

        {activeTab === 'acervo' ? (
          <div className="space-y-6">
            {/* Descrição do grupo */}
            <div className="rounded-2xl border border-turquoise/25 bg-turquoise/5 p-5 space-y-1">
              <h2 className="text-base font-bold text-fg">Uma estante com muitas vozes</h2>
              <p className="text-sm text-fg-2">{group.longDescription}</p>
            </div>

            {/* Buscar no acervo do grupo */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por título ou autor no grupo"
                  className="h-11 w-full rounded-xl border border-line/30 bg-surface pl-10 pr-4 text-sm text-fg placeholder:text-muted focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
                />
              </div>

              <select
                value={modalityFilter}
                onChange={(e) => setModalityFilter(e.target.value as 'Todas' | BookModality)}
                className="h-11 rounded-xl border border-line/30 bg-surface px-4 text-xs font-semibold text-turquoise focus:border-turquoise focus:outline-none"
              >
                <option value="Todas">Todas as modalidades</option>
                <option value="Empréstimo">Empréstimo</option>
                <option value="Troca">Troca</option>
                <option value="Doação">Doação</option>
              </select>
            </div>

            {/* Lista de exemplares do grupo */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-fg">
                Disponíveis no grupo · {groupCopies.length}
              </h3>

              {groupCopies.length === 0 ? (
                <div className="rounded-2xl border border-line/30 bg-surface p-10 text-center">
                  <BookOpen className="mx-auto mb-3 size-10 text-muted/60" />
                  <p className="text-sm font-bold text-fg">
                    Nenhum exemplar disponível encontrado
                  </p>
                  <p className="mt-1 text-xs text-fg-2">
                    Ajuste o filtro ou convide mais leitores para ampliar o acervo compartilhado.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {groupCopies.map((copy) => (
                    <article
                      key={copy.id}
                      className="flex flex-col justify-between rounded-2xl border border-line/30 bg-surface p-5 shadow-sm transition hover:border-turquoise/40"
                    >
                      <div>
                        <div className="mb-4 flex items-center gap-4">
                          <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-line/20 bg-canvas shadow-sm">
                            <img
                              src={copy.coverUrl}
                              alt={`Capa de ${copy.title}`}
                              className="size-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <span className="inline-block rounded-md bg-turquoise/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-turquoise">
                              {copy.modality}
                            </span>
                            <h4 className="text-base font-bold leading-snug text-fg line-clamp-2">
                              {copy.title}
                            </h4>
                            <p className="text-xs text-fg-2 truncate">{copy.author}</p>
                          </div>
                        </div>

                        <p className="flex items-center gap-1.5 text-xs text-fg-2">
                          <MapPin className="size-3.5 text-muted shrink-0" />
                          <span>
                            {copy.ownerName} · {copy.neighborhood}
                          </span>
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-line/15">
                        <Link
                          to={`/obra/${copy.workId}`}
                          className="inline-flex w-full items-center justify-center rounded-xl border border-turquoise/40 bg-turquoise/10 px-4 py-2 text-xs font-semibold text-turquoise transition hover:bg-turquoise hover:text-white"
                        >
                          Ver obra
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-muted pt-1">
                <Info className="size-3.5 shrink-0" />
                <span>
                  Somente exemplares disponíveis dos membros. Reservados, emprestados, pausados e transferidos ficam fora do acervo.
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Aba M5-04 · Gestão de membros */
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-fg">Membros · {group.members.length}</h2>
            </div>

            <div className="rounded-2xl border border-line/30 bg-surface divide-y divide-line/20 shadow-sm">
              {group.members.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div>
                    <p className="text-base font-bold text-fg">{member.name}</p>
                    <p
                      className={`text-xs ${
                        member.role === 'admin' ? 'font-semibold text-turquoise' : 'text-fg-2'
                      }`}
                    >
                      {member.isCurrentUser && member.role === 'admin'
                        ? 'Você · Administrador(a)'
                        : member.role === 'admin'
                          ? 'Administrador(a)'
                          : member.isCurrentUser
                            ? 'Você · Membro'
                            : 'Membro'}
                    </p>
                  </div>

                  {member.role === 'admin' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-turquoise/15 px-3 py-1 text-xs font-semibold text-turquoise">
                      <ShieldCheck className="size-3.5" />
                      <span>Administração do grupo</span>
                    </span>
                  ) : group.isAdmin ? (
                    <button
                      type="button"
                      onClick={() => setMemberToRemove(member)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-error/40 bg-error/10 px-3.5 py-2 text-xs font-semibold text-error transition hover:bg-error hover:text-white cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      <span>Remover</span>
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            {/* Proteção da administração */}
            {group.isAdmin && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-1">
                <h3 className="text-sm font-bold text-fg">
                  Sua participação como administrador(a)
                </h3>
                <p className="text-xs text-fg-2 leading-relaxed">
                  Você não pode se remover enquanto administra o grupo. É necessário transferir a administração antes de sair.
                </p>
              </div>
            )}

            <div>
              <Button
                variant="outline"
                fullWidth={false}
                onClick={() => setActiveTab('acervo')}
                className="px-5"
              >
                <ArrowLeft className="size-4 shrink-0" />
                <span>Voltar ao acervo</span>
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
