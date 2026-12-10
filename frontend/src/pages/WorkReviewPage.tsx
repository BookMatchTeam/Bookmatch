import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Star, AlertCircle, Info } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { Sprint2Storage } from '@/services/sprint2Storage'

export default function WorkReviewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const work = useMemo(() => Sprint2Storage.getWorkById(id || 'o-avesso-da-pele'), [id])
  const existingReview = useMemo(() => Sprint2Storage.getUserReviewForWork(work.id), [work.id])
  const isEditing = Boolean(existingReview)

  const [rating, setRating] = useState<number>(existingReview?.rating || 0)
  const [reviewText, setReviewText] = useState<string>(existingReview?.text || '')
  const [submitted, setSubmitted] = useState(false)

  const ratingError = submitted && rating < 1
  const textError = submitted && reviewText.trim().length === 0
  const hasErrors = ratingError || textError

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(true)

    if (rating < 1 || reviewText.trim().length === 0) {
      return
    }

    Sprint2Storage.upsertReview(work.id, rating, reviewText)
    navigate(`/obra/${work.id}`)
  }

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M9-01 · Avaliar / Editar / Validação) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Avaliação da obra
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            {hasErrors
              ? 'Antes de publicar'
              : isEditing
                ? 'Revisite sua leitura'
                : 'O que essa leitura deixou em você?'}
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            {hasErrors
              ? 'Escolha uma nota e conte o que achou da obra.'
              : isEditing
                ? 'Editar sua avaliação atualiza a nota e a resenha da obra.'
                : 'Sua avaliação é da obra e aparece em todas as cópias.'}
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          {/* Formulário Sua avaliação */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border border-line/30 bg-surface p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div>
              <h2 className="text-xl font-bold text-fg">
                {isEditing ? 'Editar minha avaliação' : 'Sua avaliação'}
              </h2>
              <p className="mt-1 text-xs text-fg-2">
                Dê uma nota de 1 a 5 estrelas e escreva sua resenha sobre a obra.
              </p>
            </div>

            {/* Seletor de estrelas */}
            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-fg">Nota da obra *</label>
              <div className="grid grid-cols-5 gap-2 sm:gap-3">
                {[1, 2, 3, 4, 5].map((value) => {
                  const selected = value <= rating
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 transition cursor-pointer ${
                        selected
                          ? 'border-amber-400 bg-amber-500/10 text-amber-600 dark:text-yellow shadow-sm'
                          : ratingError
                            ? 'border-error/60 bg-error/5 text-muted hover:border-error'
                            : 'border-line/30 bg-canvas text-muted hover:border-turquoise/50 hover:text-fg'
                      }`}
                    >
                      <Star
                        className={`size-6 ${
                          selected ? 'fill-amber-400 text-amber-500' : 'text-current'
                        }`}
                      />
                      <span className="text-[11px] font-semibold">
                        {value} {value === 1 ? 'estrela' : 'estrelas'}
                      </span>
                    </button>
                  )
                })}
              </div>

              {ratingError ? (
                <p className="text-xs font-semibold text-error">
                  Selecione uma nota de 1 a 5 estrelas.
                </p>
              ) : rating > 0 ? (
                <p className="text-xs font-semibold text-turquoise">
                  {rating} de 5 estrelas selecionadas
                </p>
              ) : null}
            </div>

            {/* Campo de resenha */}
            <div className="space-y-2">
              <label htmlFor="review-textarea" className="block text-sm font-semibold text-fg">
                Sua resenha *
              </label>
              <textarea
                id="review-textarea"
                rows={5}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Conte como foi sua experiência com esta leitura..."
                className={`w-full rounded-xl border bg-canvas p-4 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 ${
                  textError
                    ? 'border-error focus:border-error focus:ring-error/20'
                    : 'border-line/30 focus:border-turquoise focus:ring-turquoise/20'
                }`}
              />
              {textError && (
                <p className="text-xs font-semibold text-error">
                  Escreva uma resenha para publicar sua avaliação.
                </p>
              )}
            </div>

            {/* Ações */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" fullWidth={false} className="px-6">
                {isEditing ? 'Salvar alterações' : 'Publicar avaliação'}
              </Button>
              <Button
                type="button"
                variant="outline"
                fullWidth={false}
                onClick={() => navigate(`/obra/${work.id}`)}
                className="px-5"
              >
                Cancelar
              </Button>
            </div>

            {/* Aviso de uma avaliação por obra (Modo Edição) */}
            {isEditing && (
              <div className="rounded-xl border border-turquoise/25 bg-turquoise/5 p-4 flex items-start gap-3">
                <Info className="size-4 text-turquoise shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-turquoise">
                    Você já avaliou esta obra.
                  </p>
                  <p className="mt-0.5 text-xs text-fg-2">
                    Ao salvar, sua avaliação anterior será atualizada, sem criar outra.
                  </p>
                </div>
              </div>
            )}
          </form>

          {/* Sidebar Obra avaliada */}
          <aside className="rounded-2xl border border-line/30 bg-surface p-6 shadow-sm space-y-4">
            <div className="mx-auto h-56 w-40 overflow-hidden rounded-xl border border-line/20 bg-canvas shadow-md">
              <img
                src={work.coverUrl}
                alt={`Capa de ${work.title}`}
                className="size-full object-cover"
              />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-turquoise">
                Obra avaliada
              </p>
              <h3 className="mt-1 text-base font-bold text-fg">{work.title}</h3>
              <p className="text-xs text-fg-2">{work.author}</p>
              <p className="mt-2 text-xs text-muted leading-relaxed">{work.synopsis}</p>
            </div>
          </aside>
        </div>

        {/* Resumo de erros (Figma: M9-01 · Validação da avaliação) */}
        {hasErrors && (
          <div className="rounded-2xl border border-error/40 bg-error/10 p-5 flex items-start gap-3">
            <AlertCircle className="size-5 text-error shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-error">
                Não foi possível publicar ainda
              </h3>
              <p className="mt-1 text-xs text-error/90">
                {ratingError && textError
                  ? 'Revise os dois campos destacados: selecione de 1 a 5 estrelas e escreva uma resenha.'
                  : ratingError
                    ? 'Revise o campo destacado: selecione uma nota de 1 a 5 estrelas.'
                    : 'Revise o campo destacado: escreva uma resenha para publicar sua avaliação.'}
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
