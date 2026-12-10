import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Users, ShieldCheck, BookOpen, Link2 } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { Sprint2Storage } from '@/services/sprint2Storage'

export default function CreateGroupPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined)
  const [error, setError] = useState('')

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Informe o nome do grupo para continuar.')
      return
    }
    if (!description.trim()) {
      setError('Escreva uma breve descrição sobre a roda de leitura.')
      return
    }
    const created = Sprint2Storage.createGroup({
      name,
      description,
      photoUrl: photoPreview,
    })
    navigate(`/grupos/${created.id}`)
  }

  return (
    <div className="min-h-screen bg-canvas text-fg transition-colors pb-16">
      <Navbar />

      {/* Apresentação (Figma: M5-01 · Criar grupo) */}
      <section className="border-b border-line/20 bg-surface/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-turquoise">
            Criar grupo
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Uma nova roda de leitura
          </h1>
          <p className="mt-2 text-sm text-fg-2 sm:text-base">
            Reúna sua comunidade e compartilhe as estantes de vocês.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
          {/* Formulário Dados do novo grupo */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-line/30 bg-surface p-6 sm:p-8 shadow-sm space-y-6"
          >
            <h2 className="text-xl font-bold text-fg">Sobre o grupo</h2>

            {/* Foto do grupo */}
            <div className="flex flex-col gap-4 rounded-xl border border-line/25 bg-canvas/70 p-4 sm:flex-row sm:items-center">
              <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-turquoise/15 text-turquoise">
                {photoPreview ? (
                  <img src={photoPreview} alt="Prévia do grupo" className="size-full object-cover" />
                ) : (
                  <Users className="size-7" />
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-fg">Foto do grupo</p>
                <p className="text-xs text-fg-2">
                  Escolha uma imagem para representar sua roda de leitura.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line/30 bg-surface px-4 py-2 text-xs font-semibold text-turquoise transition hover:border-turquoise hover:bg-turquoise/10">
                <Camera className="size-3.5 shrink-0" />
                <span>Adicionar foto</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
            </div>

            {/* Nome do grupo */}
            <div className="space-y-1.5">
              <label htmlFor="group-name" className="block text-xs font-semibold uppercase tracking-wider text-fg">
                Nome do grupo
              </label>
              <input
                id="group-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Clube de domingo"
                className="h-11 w-full rounded-xl border border-line/30 bg-canvas px-4 text-sm text-fg placeholder:text-muted focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
              />
            </div>

            {/* Descrição */}
            <div className="space-y-1.5">
              <label
                htmlFor="group-description"
                className="block text-xs font-semibold uppercase tracking-wider text-fg"
              >
                Descrição
              </label>
              <textarea
                id="group-description"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Leituras para o fim de semana e histórias para compartilhar na nossa comunidade."
                className="w-full rounded-xl border border-line/30 bg-canvas p-4 text-sm text-fg placeholder:text-muted focus:border-turquoise focus:outline-none focus:ring-2 focus:ring-turquoise/20"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-xs font-semibold text-error">
                {error}
              </div>
            )}

            {/* Ações */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" fullWidth={false} className="px-6">
                Criar grupo
              </Button>
              <Button
                type="button"
                variant="outline"
                fullWidth={false}
                onClick={() => navigate('/grupos')}
                className="px-5"
              >
                Cancelar
              </Button>
            </div>
          </form>

          {/* Sidebar Como o grupo funciona */}
          <aside className="rounded-2xl border border-turquoise/25 bg-turquoise/5 p-6 space-y-4">
            <h2 className="text-lg font-bold text-fg">Sua roda começa aqui</h2>

            <div className="space-y-3 text-sm text-fg-2">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="size-4 text-turquoise shrink-0 mt-0.5" />
                <p className="font-semibold text-fg">
                  Você será administrador(a) do grupo.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Link2 className="size-4 text-turquoise shrink-0 mt-0.5" />
                <p>
                  Depois de criar, convide pessoas por link ou pela busca de leitores.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <BookOpen className="size-4 text-turquoise shrink-0 mt-0.5" />
                <p>O acervo reúne apenas exemplares disponíveis dos membros.</p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
