import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SlidersHorizontal, Info } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import {
  DEFAULT_SEARCH_FILTERS,
  Sprint2Storage,
  type BookModality,
  type SearchFilters,
} from '@/services/sprint2Storage'

const MODALITIES: Array<'Todas' | BookModality> = ['Todas', 'Empréstimo', 'Doação', 'Troca']

export default function SearchFiltersPage() {
  const navigate = useNavigate()
  const [filters, setFilters] = useState<SearchFilters>(() => Sprint2Storage.getSearchFilters())
  const groups = useMemo(() => Sprint2Storage.getGroups().filter((g) => g.isMember), [])

  const selectedGroupName = useMemo(() => {
    if (filters.groupId === 'all') return null
    return groups.find((g) => g.id === filters.groupId)?.name || null
  }, [groups, filters.groupId])

  const summarySentence = useMemo(() => {
    const parts: string[] = ['exemplares disponíveis']
    if (filters.modality !== 'Todas') {
      parts.push(`para ${filters.modality.toLowerCase()}`)
    }
    if (filters.peopleScope === 'friends') {
      parts.push('de pessoas que você segue')
    }
    if (selectedGroupName) {
      parts.push(`do grupo ${selectedGroupName}`)
    }
    if (filters.neighborhood.trim() && filters.city.trim()) {
      parts.push(`em ${filters.neighborhood.trim()}, ${filters.city.trim()}`)
    } else if (filters.city.trim()) {
      parts.push(`em ${filters.city.trim()}`)
    } else if (filters.neighborhood.trim()) {
      parts.push(`no bairro ${filters.neighborhood.trim()}`)
    }
    return `A busca encontrará apenas ${parts.join(', ')}.`
  }, [filters, selectedGroupName])

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault()
    Sprint2Storage.saveSearchFilters(filters)
    navigate('/busca')
  }

  const handleClear = () => {
    setFilters({ ...DEFAULT_SEARCH_FILTERS })
  }

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M3-02 · Selecionar filtros) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Filtros de busca
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Uma busca do seu jeito
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            Combine modalidade, pessoas, grupo e localização.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <form
          onSubmit={handleApply}
          className="rounded-2xl border border-line/30 bg-surface p-6 sm:p-8 shadow-sm space-y-6"
        >
          <div className="flex items-center gap-2 border-b border-line/20 pb-4">
            <SlidersHorizontal className="size-5 text-turquoise" />
            <h2 className="text-lg font-bold text-fg">Filtrar exemplares</h2>
          </div>

          {/* Modalidade */}
          <div className="space-y-2.5">
            <label className="block text-sm font-semibold text-fg">Modalidade</label>
            <div className="flex flex-wrap gap-2">
              {MODALITIES.map((mod) => {
                const active = filters.modality === mod
                return (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => setFilters({ ...filters, modality: mod })}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-turquoise text-white shadow-sm'
                        : 'border border-line/30 bg-canvas text-fg-2 hover:border-turquoise/50 hover:text-fg'
                    }`}
                  >
                    {mod}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Filtro de pessoas */}
          <div className="space-y-2.5">
            <label className="block text-sm font-semibold text-fg">
              De quem você quer encontrar livros?
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFilters({ ...filters, peopleScope: 'all' })}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  filters.peopleScope === 'all'
                    ? 'bg-turquoise text-white shadow-sm'
                    : 'border border-line/30 bg-canvas text-fg-2 hover:border-turquoise/50 hover:text-fg'
                }`}
              >
                Toda a comunidade
              </button>
              <button
                type="button"
                onClick={() => setFilters({ ...filters, peopleScope: 'friends' })}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  filters.peopleScope === 'friends'
                    ? 'bg-turquoise text-white shadow-sm'
                    : 'border border-line/30 bg-canvas text-fg-2 hover:border-turquoise/50 hover:text-fg'
                }`}
              >
                Somente amigos
              </button>
            </div>
          </div>

          {/* Grupo */}
          <div className="space-y-1.5">
            <label htmlFor="filter-group" className="block text-sm font-semibold text-fg">
              Grupo
            </label>
            <select
              id="filter-group"
              value={filters.groupId}
              onChange={(e) => setFilters({ ...filters, groupId: e.target.value })}
              className="h-11 w-full rounded-xl border border-line/30 bg-canvas px-3.5 text-sm text-fg focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
            >
              <option value="all">Todos os grupos</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted">
              Você também pode selecionar “Todos os grupos”.
            </p>
          </div>

          {/* Localização */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="filter-city" className="mb-1.5 block text-sm font-semibold text-fg">
                  Cidade
                </label>
                <input
                  id="filter-city"
                  type="text"
                  value={filters.city}
                  onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                  placeholder="Ex: São Paulo, Belém..."
                  className="h-11 w-full rounded-xl border border-line/30 bg-canvas px-3.5 text-sm text-fg placeholder:text-muted focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
                />
              </div>
              <div>
                <label
                  htmlFor="filter-neighborhood"
                  className="mb-1.5 block text-sm font-semibold text-fg"
                >
                  Bairro
                </label>
                <input
                  id="filter-neighborhood"
                  type="text"
                  value={filters.neighborhood}
                  onChange={(e) => setFilters({ ...filters, neighborhood: e.target.value })}
                  placeholder="Ex: Pinheiros, Nazaré..."
                  className="h-11 w-full rounded-xl border border-line/30 bg-canvas px-3.5 text-sm text-fg placeholder:text-muted focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
                />
              </div>
            </div>
            <p className="text-xs text-muted">
              Sem uma localização selecionada, a busca não restringe por esse campo.
            </p>
          </div>

          {/* Combinação de filtros */}
          <div className="rounded-xl border border-turquoise/25 bg-turquoise/5 p-4 space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-fg">
              <Info className="size-4 text-turquoise shrink-0" />
              <span>Todos os filtros são aplicados juntos</span>
            </div>
            <p className="text-xs text-fg-2 leading-relaxed">{summarySentence}</p>
          </div>

          {/* Ações */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" fullWidth={false} className="px-6">
              Aplicar filtros
            </Button>
            <Button type="button" variant="outline" fullWidth={false} onClick={handleClear}>
              Limpar filtros
            </Button>
            <Button
              type="button"
              variant="ghost"
              fullWidth={false}
              onClick={() => navigate('/busca')}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </main>
    </div>
  )
}
