import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  MapPin,
  BookOpen,
  UserPlus,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { Sprint2Storage, type PersonProfile } from '@/services/sprint2Storage'

export default function ReadersPage() {
  const [people, setPeople] = useState<PersonProfile[]>(() => Sprint2Storage.getPeople())
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [activeTab, setActiveTab] = useState<'resultados' | 'seguindo'>('resultados')

  const followingList = useMemo(() => people.filter((p) => p.isFollowing), [people])

  const filteredPeople = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase()
    const base = activeTab === 'seguindo' ? followingList : people
    if (!q) return base
    return base.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q)
    )
  }, [people, followingList, activeTab, appliedSearch])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setAppliedSearch(searchInput)
  }

  const handleToggleFollow = (id: string) => {
    const updated = Sprint2Storage.toggleFollow(id)
    setPeople(updated)
  }

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M4-01 e M4-02 · Pessoas) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Pessoas e conexões
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Encontre quem lê com você
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            Busque pessoas por nome ou e-mail e aproxime suas leituras.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Card Pesquisar pessoas */}
        <form
          onSubmit={handleSearch}
          className="rounded-2xl border border-line/30 bg-surface p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="people-search-input"
                className="mb-1.5 block text-xs font-semibold text-fg"
              >
                Nome ou e-mail
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  id="people-search-input"
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    if (!e.target.value.trim()) setAppliedSearch('')
                  }}
                  placeholder="Ex: Ana, rafael.lima@bookmatch.app..."
                  className="h-11 w-full rounded-xl border border-line/30 bg-canvas pl-10 pr-4 text-sm text-fg placeholder:text-muted focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
                />
              </div>
            </div>
            <Button type="submit" fullWidth={false} className="h-11 px-6">
              Buscar pessoas
            </Button>
          </div>
        </form>

        {/* Abas de pessoas */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('resultados')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'resultados'
                ? 'bg-turquoise text-white shadow-sm'
                : 'border border-line/30 bg-surface text-fg-2 hover:border-turquoise/40 hover:text-fg'
            }`}
          >
            Resultados · {people.length}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('seguindo')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'seguindo'
                ? 'bg-turquoise text-white shadow-sm'
                : 'border border-line/30 bg-surface text-fg-2 hover:border-turquoise/40 hover:text-fg'
            }`}
          >
            Seguindo · {followingList.length}
          </button>
        </div>

        {/* Lista de pessoas encontradas */}
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-fg">
            {activeTab === 'seguindo' ? 'Pessoas que você segue' : 'Pessoas encontradas'}
          </h2>

          {filteredPeople.length === 0 ? (
            <div className="rounded-2xl border border-line/30 bg-surface p-10 text-center shadow-sm">
              <Users className="mx-auto mb-3 size-10 text-muted/60" />
              <h3 className="text-base font-bold text-fg">
                {activeTab === 'seguindo'
                  ? 'Você ainda não segue nenhum leitor'
                  : 'Nenhuma pessoa encontrada'}
              </h3>
              <p className="mt-1 text-xs text-fg-2">
                {activeTab === 'seguindo'
                  ? 'Explore a aba Resultados e siga leitores para filtrar livros pelo filtro “Somente amigos”.'
                  : 'Tente buscar por outro nome ou e-mail.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPeople.map((person) => {
                const initials = person.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()
                return (
                  <div
                    key={person.id}
                    className="flex flex-col gap-4 rounded-2xl border border-line/30 bg-surface p-5 shadow-sm transition hover:border-turquoise/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-tr ${person.avatarBg} text-sm font-bold text-white shadow-sm`}
                      >
                        {initials}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-fg">{person.name}</h3>
                          <span className="text-xs text-muted">{person.username}</span>
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-fg-2">
                          <MapPin className="size-3.5 text-muted shrink-0" />
                          <span>
                            {person.neighborhood} · {person.city}
                          </span>
                          <span className="text-muted">·</span>
                          <BookOpen className="size-3.5 text-turquoise shrink-0" />
                          <span>{person.booksCount} livros no acervo</span>
                        </p>
                        <p className="text-xs text-muted">{person.bio}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:shrink-0">
                      {person.isFollowing ? (
                        <Button
                          variant="outline"
                          fullWidth={false}
                          onClick={() => handleToggleFollow(person.id)}
                          className="px-4 py-2 text-xs"
                        >
                          <UserCheck className="size-3.5 shrink-0" />
                          <span>Seguindo</span>
                        </Button>
                      ) : (
                        <Button
                          fullWidth={false}
                          onClick={() => handleToggleFollow(person.id)}
                          className="px-4 py-2 text-xs"
                        >
                          <UserPlus className="size-3.5 shrink-0" />
                          <span>Seguir</span>
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Estado de seguimento (Figma: "Sua rede, do seu jeito") */}
        <div className="rounded-2xl border border-turquoise/25 bg-turquoise/5 p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-fg">Sua rede, do seu jeito</h3>
            <p className="mt-1 text-sm text-fg-2">
              Ao seguir alguém, você pode encontrar seus exemplares pelo filtro{' '}
              <Link to="/busca/filtros" className="font-semibold text-turquoise underline">
                “Somente amigos”
              </Link>
              .
            </p>
          </div>

          {followingList.length > 0 && (
            <div className="space-y-2 border-t border-line/20 pt-3">
              {followingList.slice(0, 3).map((person) => (
                <div
                  key={person.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface/80 px-4 py-2.5 border border-line/20"
                >
                  <span className="text-xs font-medium text-fg-2">
                    <strong className="text-fg">{person.name}</strong> · Você segue esta pessoa
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleFollow(person.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line/30 bg-canvas px-3 py-1.5 text-xs font-semibold text-turquoise transition hover:border-error/40 hover:bg-error/10 hover:text-error cursor-pointer"
                  >
                    <UserMinus className="size-3.5" />
                    <span>Deixar de seguir</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
