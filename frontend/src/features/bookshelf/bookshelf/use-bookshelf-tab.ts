import { useSearchParams } from 'react-router'

export const bookshelfTabs = ['offered', 'in-progress', 'history'] as const

export type BookshelfTab = (typeof bookshelfTabs)[number]

const defaultTab: BookshelfTab = 'offered'

/** Nomes das abas na URL, em português como as rotas. */
const tabSlugs: Record<BookshelfTab, string> = {
  offered: 'ofereco',
  'in-progress': 'em-andamento',
  history: 'historico',
}

/** Aba da Estante, guardada na URL. */
export function useBookshelfTab() {
  const [searchParams, setSearchParams] = useSearchParams()
  const slug = searchParams.get('aba')
  const tab = bookshelfTabs.find((value) => tabSlugs[value] === slug) ?? defaultTab

  function setTab(value: BookshelfTab) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)

        if (value === defaultTab) next.delete('aba')
        else next.set('aba', tabSlugs[value])

        return next
      },
      { replace: true },
    )
  }

  return { tab, setTab }
}
