import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search,
  SlidersHorizontal,
  X,
  BookOpen,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import {
  INITIAL_COPIES,
  Sprint2Storage,
  type SearchFilters,
} from '@/services/sprint2Storage'

type SearchType = 'titulo' | 'autor' | 'isbn'

const PAGE_SIZE = 6

export default function SearchBooksPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [searchType, setSearchType] = useState<SearchType>('titulo')
  const [queryInput, setQueryInput] = useState(searchParams.get('q') || '')
  const [appliedQuery, setAppliedQuery] = useState(searchParams.get('q') || '')
  const [filters, setFilters] = useState<SearchFilters>(() => Sprint2Storage.getSearchFilters())
  const [page, setPage] = useState(1)

  const people = useMemo(() => Sprint2Storage.getPeople(), [])
  const groups = useMemo(() => Sprint2Storage.getGroups(), [])

  const followingIds = useMemo(
    () => new Set(people.filter((p) => p.isFollowing).map((p) => p.id)),
    [people]
  )

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === filters.groupId),
    [groups, filters.groupId]
  )

  const filteredCopies = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase()
    return INITIAL_COPIES.filter((copy) => {
      if (q) {
        if (searchType === 'titulo' && !copy.title.toLowerCase().includes(q)) return false
        if (searchType === 'autor' && !copy.author.toLowerCase().includes(q)) return false
        if (
          searchType === 'isbn' &&
          !copy.isbn.replace(/[^0-9xX]/g, '').includes(q.replace(/[^0-9xX]/g, ''))
        ) {
          return false
        }
      }
      if (filters.modality !== 'Todas' && copy.modality !== filters.modality) return false
      if (filters.peopleScope === 'friends' && !followingIds.has(copy.ownerId)) return false
      if (filters.groupId !== 'all' && !copy.groupIds.includes(filters.groupId)) return false
      if (
        filters.city.trim() &&
        !copy.city.toLowerCase().includes(filters.city.trim().toLowerCase())
      ) {
        return false
      }
      if (
        filters.neighborhood.trim() &&
        !copy.neighborhood.toLowerCase().includes(filters.neighborhood.trim().toLowerCase())
      ) {
        return false
      }
      return true
    })
  }, [appliedQuery, searchType, filters, followingIds])

  const totalPages = Math.max(1, Math.ceil(filteredCopies.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedCopies = filteredCopies.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  const updateFilters = (next: SearchFilters) => {
    setFilters(next)
    Sprint2Storage.saveSearchFilters(next)
    setPage(1)
  }

  const handleClearFilters = () => {
    const cleared = Sprint2Storage.clearSearchFilters()
    setFilters(cleared)
    setPage(1)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setAppliedQuery(queryInput)
    setPage(1)
    if (queryInput.trim()) {
      setSearchParams({ q: queryInput.trim() })
    } else {
      setSearchParams({})
    }
  }

  const handleAlterSearch = () => {
    setQueryInput('')
    setAppliedQuery('')
    setSearchParams({})
    setPage(1)
    const input = document.getElementById('search-work-input')
    input?.focus()
  }

  const hasActiveFilters =
    filters.modality !== 'Todas' ||
    filters.peopleScope === 'friends' ||
    filters.groupId !== 'all' ||
    Boolean(filters.city.trim()) ||
    Boolean(filters.neighborhood.trim())

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M3-01 / M3-02) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Busca de obras
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Encontre sua próxima leitura
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            {filteredCopies.length === 0
              ? 'Combine filtros para encontrar um livro perto de você.'
              : 'Busque nas bibliotecas da sua rede. Só aparecem exemplares disponíveis.'}
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Card Busca por obra */}
        <div className="rounded-2xl border border-line/30 bg-surface p-6 shadow-sm space-y-5">
          {/* Tipo de busca */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'titulo', label: 'Título' },
                { id: 'autor', label: 'Autor' },
                { id: 'isbn', label: 'ISBN' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSearchType(tab.id)
                  setPage(1)
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  searchType === tab.id
                    ? 'bg-turquoise text-white shadow-sm'
                    : 'border border-line/30 bg-canvas text-fg-2 hover:border-turquoise/50 hover:text-fg'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Termo de busca */}
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="search-work-input"
                className="mb-1.5 block text-xs font-semibold text-fg"
              >
                O que você quer ler?
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  id="search-work-input"
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder={
                    searchType === 'titulo'
                      ? 'Ex: O avesso da pele, Torto Arado...'
                      : searchType === 'autor'
                        ? 'Ex: Jeferson Tenório, George Orwell...'
                        : 'Ex: 978-8535933383'
                  }
                  className="h-11 w-full rounded-xl border border-line/30 bg-canvas pl-10 pr-4 text-sm text-fg placeholder:text-muted focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
                />
              </div>
            </div>
            <Button type="submit" fullWidth={false} className="h-11 px-6">
              Buscar
            </Button>
          </form>

          {/* Filtros combinados */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {filters.modality !== 'Todas' && (
              <button
                type="button"
                onClick={() => updateFilters({ ...filters, modality: 'Todas' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-turquoise px-3 py-1.5 text-xs font-semibold text-white hover:bg-turquoise/90 cursor-pointer"
              >
                <span>{filters.modality}</span>
                <X className="size-3.5" />
              </button>
            )}

            {filters.peopleScope === 'friends' && (
              <button
                type="button"
                onClick={() => updateFilters({ ...filters, peopleScope: 'all' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-turquoise px-3 py-1.5 text-xs font-semibold text-white hover:bg-turquoise/90 cursor-pointer"
              >
                <span>Somente amigos</span>
                <X className="size-3.5" />
              </button>
            )}

            {activeGroup && (
              <button
                type="button"
                onClick={() => updateFilters({ ...filters, groupId: 'all' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-turquoise px-3 py-1.5 text-xs font-semibold text-white hover:bg-turquoise/90 cursor-pointer"
              >
                <span>{activeGroup.name}</span>
                <X className="size-3.5" />
              </button>
            )}

            {filters.city.trim() && (
              <button
                type="button"
                onClick={() => updateFilters({ ...filters, city: '' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-turquoise px-3 py-1.5 text-xs font-semibold text-white hover:bg-turquoise/90 cursor-pointer"
              >
                <span>{filters.city}</span>
                <X className="size-3.5" />
              </button>
            )}

            {filters.neighborhood.trim() && (
              <button
                type="button"
                onClick={() => updateFilters({ ...filters, neighborhood: '' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-turquoise px-3 py-1.5 text-xs font-semibold text-white hover:bg-turquoise/90 cursor-pointer"
              >
                <span>{filters.neighborhood}</span>
                <X className="size-3.5" />
              </button>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line/30 bg-canvas px-3 py-1.5 text-xs font-semibold text-turquoise hover:bg-turquoise/10 cursor-pointer"
              >
                Limpar filtros
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/busca/filtros')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-turquoise/40 bg-turquoise/10 px-3.5 py-1.5 text-xs font-semibold text-turquoise hover:bg-turquoise/20 cursor-pointer"
            >
              <SlidersHorizontal className="size-3.5" />
              <span>Editar filtros</span>
            </button>
          </div>
        </div>

        {/* Resultados ou Estado Vazio (M3-02 · Busca sem resultados) */}
        {filteredCopies.length === 0 ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-line/30 bg-surface px-6 py-14 text-center shadow-sm">
              <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-turquoise/10 text-turquoise">
                <BookOpen className="size-7" />
              </div>
              <h2 className="text-xl font-bold text-fg">
                Nenhum livro por aqui, por enquanto
              </h2>
              <p className="mt-2 max-w-md text-sm text-fg-2">
                Não encontramos exemplares para esse termo com os filtros atuais.
              </p>
              <p className="mt-1 max-w-md text-sm text-fg-2">
                Tente outro título, autor ou ISBN, ou remova um dos filtros.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button fullWidth={false} onClick={handleClearFilters} className="px-5">
                  Limpar filtros
                </Button>
                <Button
                  variant="outline"
                  fullWidth={false}
                  onClick={handleAlterSearch}
                  className="px-5"
                >
                  Alterar busca
                </Button>
              </div>
            </div>

            <p className="text-center text-xs text-muted">
              0 resultados · Isso não é um erro: sua busca pode ser ajustada.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Total encontrado */}
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold text-fg">
                {filteredCopies.length}{' '}
                {filteredCopies.length === 1 ? 'exemplar disponível' : 'exemplares disponíveis'}
              </h2>
              {appliedQuery.trim() && (
                <p className="text-sm text-fg-2">
                  Mostrando resultados para <strong>“{appliedQuery.trim()}”</strong>
                </p>
              )}
            </div>

            {/* Grid de exemplares */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedCopies.map((copy) => {
                const isFollowed = followingIds.has(copy.ownerId)
                return (
                  <article
                    key={copy.id}
                    className="flex flex-col justify-between rounded-2xl border border-line/30 bg-surface p-5 shadow-sm transition hover:border-turquoise/40 hover:shadow-md"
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
                          <span className="inline-block rounded-md bg-turquoise/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-turquoise">
                            {copy.modality}
                          </span>
                          <h3 className="text-base font-bold leading-snug text-fg line-clamp-2">
                            {copy.title}
                          </h3>
                          <p className="text-xs text-fg-2 truncate">{copy.author}</p>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <p className="font-semibold text-fg">
                          {copy.ownerName}
                          {isFollowed && (
                            <span className="ml-1.5 font-medium text-turquoise">· Você segue</span>
                          )}
                        </p>
                        <p className="flex items-center gap-1 text-fg-2">
                          <MapPin className="size-3.5 text-muted shrink-0" />
                          <span>
                            {copy.neighborhood} · {copy.city}
                          </span>
                        </p>
                        <p className="text-muted">Estado: {copy.condition}</p>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-line/15">
                      <Link
                        to={`/obra/${copy.workId}`}
                        className="inline-flex w-full items-center justify-center rounded-xl border border-turquoise/40 bg-turquoise/10 px-4 py-2 text-xs font-semibold text-turquoise transition hover:bg-turquoise hover:text-white"
                      >
                        Ver obra
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* Paginação */}
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-line/30 bg-surface px-3.5 py-2 text-xs font-semibold text-turquoise transition hover:bg-turquoise/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="size-3.5" />
                <span>Anterior</span>
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  className={`grid size-9 place-items-center rounded-lg text-xs font-semibold transition cursor-pointer ${
                    num === currentPage
                      ? 'bg-turquoise text-white shadow-sm'
                      : 'border border-line/30 bg-surface text-fg-2 hover:bg-canvas'
                  }`}
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-line/30 bg-surface px-3.5 py-2 text-xs font-semibold text-turquoise transition hover:bg-turquoise/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Próxima</span>
                <ChevronRight className="size-3.5" />
              </button>
            </div>

            {/* Nota de disponibilidade */}
            <div className="flex items-center justify-center gap-2 text-xs text-muted">
              <Info className="size-3.5 shrink-0" />
              <span>
                Exemplares reservados, emprestados, pausados ou transferidos não aparecem na busca.
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
