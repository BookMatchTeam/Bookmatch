import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Star, Edit3, ArrowRight, Info } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { INITIAL_COPIES, Sprint2Storage } from '@/services/sprint2Storage'

export default function WorkDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const work = useMemo(() => Sprint2Storage.getWorkById(id || 'o-avesso-da-pele'), [id])
  const reviews = useMemo(() => Sprint2Storage.getReviews(work.id), [work.id])
  const userReview = useMemo(() => Sprint2Storage.getUserReviewForWork(work.id), [work.id])

  const availableCopies = useMemo(
    () => INITIAL_COPIES.filter((c) => c.workId === work.id),
    [work.id]
  )

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
    return sum / reviews.length
  }, [reviews])

  const formattedAverage = averageRating.toFixed(1).replace('.', ',')

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M9-02 · Página da obra) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Página da obra
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            {work.title}
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            {work.author} · Obra e avaliações da comunidade.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Card Resumo da obra + Média da comunidade */}
        <section className="rounded-2xl border border-line/30 bg-surface p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
            {/* Capa */}
            <div className="h-52 w-36 shrink-0 overflow-hidden rounded-xl border border-line/20 bg-canvas shadow-md">
              <img
                src={work.coverUrl}
                alt={`Capa de ${work.title}`}
                className="size-full object-cover"
              />
            </div>

            {/* Dados da obra */}
            <div className="flex-1 space-y-2.5">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-turquoise">
                OBRA
              </span>
              <h2 className="text-2xl font-bold text-fg">{work.title}</h2>
              <p className="text-base font-medium text-fg-2">{work.author}</p>
              <p className="text-sm text-fg-2 leading-relaxed">{work.synopsis}</p>
              <p className="flex items-start gap-2 pt-1 text-xs font-semibold text-turquoise">
                <Info className="size-4 shrink-0 mt-0.5" />
                <span>
                  A nota é da obra, não de uma cópia ou de quem compartilha o livro.
                </span>
              </p>
            </div>

            {/* Média da comunidade */}
            <div className="w-full shrink-0 rounded-2xl border border-line/20 bg-canvas p-6 lg:w-72 space-y-3">
              <div className="text-4xl font-bold tracking-tight text-fg">
                {reviews.length > 0 ? `${formattedAverage} / 5` : '— / 5'}
              </div>

              <div className="flex items-center gap-1 text-amber-500">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`size-5 ${
                      n <= Math.round(averageRating)
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-line/40'
                    }`}
                  />
                ))}
              </div>

              <p className="text-xs text-fg-2">
                {reviews.length}{' '}
                {reviews.length === 1
                  ? 'avaliação da comunidade'
                  : 'avaliações da comunidade'}
              </p>

              <Button
                onClick={() => navigate(`/obra/${work.id}/avaliar`)}
                className="mt-2 py-2.5 text-xs"
              >
                {userReview ? (
                  <>
                    <Edit3 className="size-3.5 shrink-0" />
                    <span>Editar minha avaliação</span>
                  </>
                ) : (
                  <span>Avaliar obra</span>
                )}
              </Button>
            </div>
          </div>
        </section>

        {/* Cabeçalho e Lista de Resenhas da comunidade */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-fg">O que a comunidade achou</h2>
            <p className="mt-1 text-xs text-fg-2">
              Média compartilhada por todas as cópias desta obra.
            </p>
          </div>

          <div className="rounded-2xl border border-line/30 bg-surface divide-y divide-line/20 shadow-sm">
            {reviews.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted">
                Ainda não há avaliações para esta obra. Seja o primeiro a compartilhar sua leitura!
              </div>
            ) : (
              reviews.map((review) => (
                <article key={review.id} className="p-6 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-fg">{review.authorName}</h3>
                      {review.isCurrentUser && (
                        <span className="rounded-full bg-turquoise/15 px-2.5 py-0.5 text-[10px] font-semibold text-turquoise">
                          Sua avaliação
                        </span>
                      )}
                      <span className="text-xs text-muted">· {review.updatedAt}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-yellow">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`size-3.5 ${
                              n <= review.rating
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-line/40'
                            }`}
                          />
                        ))}
                      </div>
                      <span>· {review.rating}/5</span>
                    </div>
                  </div>

                  <p className="text-sm text-fg-2 leading-relaxed">{review.text}</p>
                </article>
              ))
            )}
          </div>
        </section>

        {/* Card Exemplares da obra */}
        <section className="rounded-2xl border border-turquoise/25 bg-turquoise/5 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-fg">
              {availableCopies.length}{' '}
              {availableCopies.length === 1
                ? 'exemplar disponível na sua busca'
                : 'exemplares disponíveis na sua busca'}
            </h3>
            <p className="mt-0.5 text-xs text-fg-2">
              A avaliação acima vale para todos eles.
            </p>
          </div>
          <Button
            variant="outline"
            fullWidth={false}
            onClick={() => navigate(`/busca?q=${encodeURIComponent(work.title)}`)}
            className="px-5 py-2.5 text-xs"
          >
            <span>Ver exemplares</span>
            <ArrowRight className="size-3.5 shrink-0" />
          </Button>
        </section>
      </main>
    </div>
  )
}
