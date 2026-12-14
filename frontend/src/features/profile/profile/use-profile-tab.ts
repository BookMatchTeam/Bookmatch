import { useSearchParams } from 'react-router'

export const profileTabs = ['about', 'reviews'] as const

export type ProfileTab = (typeof profileTabs)[number]

const defaultTab: ProfileTab = 'about'

/** Nomes das abas na URL, em português como as rotas. */
const tabSlugs: Record<ProfileTab, string> = {
  about: 'sobre',
  reviews: 'avaliacoes',
}

/** Aba do perfil, guardada na URL. */
export function useProfileTab() {
  const [searchParams, setSearchParams] = useSearchParams()
  const slug = searchParams.get('aba')
  const tab = profileTabs.find((value) => tabSlugs[value] === slug) ?? defaultTab

  function setTab(value: ProfileTab) {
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
