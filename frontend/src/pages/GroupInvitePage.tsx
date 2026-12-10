import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Copy, Check, Search, Send, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { Sprint2Storage } from '@/services/sprint2Storage'

export default function GroupInvitePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const group = useMemo(
    () => Sprint2Storage.getGroupById(id || 'leitores-de-pinheiros') || Sprint2Storage.getGroups()[0],
    [id]
  )

  const [copied, setCopied] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [sentIds, setSentIds] = useState<string[]>(() => Sprint2Storage.getSentInvites(group.id))
  const [lastInvitedName, setLastInvitedName] = useState<string | null>(() => {
    const initialSent = Sprint2Storage.getSentInvites(group.id)
    if (initialSent.length > 0) {
      const person = Sprint2Storage.getPeople().find((p) => p.id === initialSent[initialSent.length - 1])
      return person?.name || null
    }
    return null
  })

  const inviteUrl = `bookmatch.app/convite/${group.inviteCode}`

  const memberIds = useMemo(() => new Set(group.members.map((m) => m.id)), [group.members])

  const candidates = useMemo(() => {
    const people = Sprint2Storage.getPeople().filter((p) => !memberIds.has(p.id))
    const q = appliedSearch.trim().toLowerCase()
    if (!q) return people
    return people.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q)
    )
  }, [memberIds, appliedSearch])

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://${inviteUrl}`)
    } catch {
      // fallback silencioso
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const handleInvite = (personId: string, personName: string) => {
    const updated = Sprint2Storage.sendInvite(group.id, personId)
    setSentIds(updated)
    setLastInvitedName(personName)
  }

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M5-02 · Convidar pessoas) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Convidar pessoas
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Convide para a roda
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            {group.name} · Convide por busca ou compartilhe um link.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Card Convite por link */}
        <section className="rounded-2xl border border-line/30 bg-surface p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-bold text-fg">Compartilhe o convite</h2>
            <p className="mt-1 text-sm text-fg-2">
              Envie o link para quem você quer trazer para o grupo.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-fg">
                Link de convite · exemplo
              </label>
              <div className="flex h-11 items-center rounded-xl border border-line/30 bg-canvas px-4 text-sm text-fg-2 select-all">
                {inviteUrl}
              </div>
            </div>
            <Button fullWidth={false} onClick={handleCopyLink} className="h-11 px-5">
              {copied ? (
                <>
                  <Check className="size-4 shrink-0" />
                  <span>Link copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="size-4 shrink-0" />
                  <span>Copiar link</span>
                </>
              )}
            </Button>
          </div>
        </section>

        {/* Card Convite por busca */}
        <section className="rounded-2xl border border-line/30 bg-surface p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-bold text-fg">Ou encontre uma pessoa</h2>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              setAppliedSearch(searchInput)
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="invite-search"
                className="mb-1.5 block text-xs font-semibold text-fg"
              >
                Nome ou e-mail
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  id="invite-search"
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    if (!e.target.value.trim()) setAppliedSearch('')
                  }}
                  placeholder="Ex: Lucas, ana.beatriz@bookmatch.app..."
                  className="h-11 w-full rounded-xl border border-line/30 bg-canvas pl-10 pr-4 text-sm text-fg placeholder:text-muted focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
                />
              </div>
            </div>
            <Button type="submit" fullWidth={false} className="h-11 px-6">
              Buscar
            </Button>
          </form>

          <div className="divide-y divide-line/20">
            {candidates.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">
                Nenhum leitor encontrado para esse termo.
              </p>
            ) : (
              candidates.map((person) => {
                const alreadySent = sentIds.includes(person.id)
                return (
                  <div
                    key={person.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-fg">{person.name}</p>
                      <p className="text-xs text-fg-2">
                        {person.neighborhood} · {person.city} ({person.email})
                      </p>
                    </div>
                    {alreadySent ? (
                      <Button
                        variant="outline"
                        fullWidth={false}
                        disabled
                        className="px-4 py-2 text-xs opacity-80"
                      >
                        <Check className="size-3.5 shrink-0" />
                        <span>Convite enviado</span>
                      </Button>
                    ) : (
                      <Button
                        fullWidth={false}
                        onClick={() => handleInvite(person.id, person.name)}
                        className="px-4 py-2 text-xs"
                      >
                        <Send className="size-3.5 shrink-0" />
                        <span>Convidar</span>
                      </Button>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </section>

        {/* Confirmação de envio */}
        {lastInvitedName && (
          <div className="flex items-start gap-3 rounded-2xl border border-turquoise/30 bg-turquoise/10 p-5">
            <CheckCircle2 className="size-5 text-turquoise shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-turquoise">
                Convite enviado para {lastInvitedName}.
              </p>
              <p className="mt-0.5 text-xs text-fg-2">
                A pessoa poderá aceitar ou recusar antes de participar.
              </p>
            </div>
          </div>
        )}

        <div>
          <Button
            variant="outline"
            fullWidth={false}
            onClick={() => navigate(`/grupos/${group.id}`)}
            className="px-5"
          >
            <ArrowLeft className="size-4 shrink-0" />
            <span>Voltar ao grupo</span>
          </Button>
        </div>
      </main>
    </div>
  )
}
