export type BookModality = 'Empréstimo' | 'Doação' | 'Troca'

export interface PersonProfile {
  id: string
  name: string
  username: string
  email: string
  neighborhood: string
  city: string
  bio: string
  booksCount: number
  genres: string[]
  isFollowing: boolean
  avatarBg: string
}

export interface GroupMember {
  id: string
  name: string
  email: string
  role: 'admin' | 'member'
  isCurrentUser?: boolean
}

export interface ReadingGroup {
  id: string
  name: string
  description: string
  longDescription: string
  city: string
  photoUrl?: string
  bannerGradient: string
  isMember: boolean
  isAdmin: boolean
  members: GroupMember[]
  inviteCode: string
}

export type InviteStatus = 'pending' | 'accepted' | 'expired' | 'declined'

export interface GroupInvite {
  id: string
  groupId: string
  groupName: string
  groupDescription: string
  groupMembersCount: number
  inviterName: string
  status: InviteStatus
}

export interface WorkReview {
  id: string
  workId: string
  authorName: string
  isCurrentUser?: boolean
  rating: number
  text: string
  updatedAt: string
}

export interface WorkItem {
  id: string
  title: string
  author: string
  isbn: string
  synopsis: string
  genre: string
  coverGradient: string
  coverUrl: string
}

export interface AvailableCopy {
  id: string
  workId: string
  title: string
  author: string
  isbn: string
  ownerId: string
  ownerName: string
  modality: BookModality
  condition: string
  city: string
  neighborhood: string
  groupIds: string[]
  coverGradient: string
  coverUrl: string
}

export interface SearchFilters {
  modality: 'Todas' | BookModality
  peopleScope: 'all' | 'friends'
  groupId: string // 'all' or group id
  city: string
  neighborhood: string
}

const KEYS = {
  PEOPLE: 'bm_s2_people',
  GROUPS: 'bm_s2_groups',
  INVITES: 'bm_s2_invites',
  SENT_INVITES: 'bm_s2_sent_invites',
  REVIEWS: 'bm_s2_reviews',
  SEARCH_FILTERS: 'bm_s2_search_filters',
}

export const INITIAL_WORKS: WorkItem[] = [
  {
    id: 'o-avesso-da-pele',
    title: 'O avesso da pele',
    author: 'Jeferson Tenório',
    isbn: '978-8535933383',
    synopsis: 'Uma leitura sobre memória, identidade e relações familiares.',
    genre: 'Literatura Brasileira',
    coverGradient: 'from-amber-700 via-orange-800 to-stone-900',
    coverUrl: '/covers/o-avesso-da-pele.png',
  },
  {
    id: 'vidas-secas',
    title: 'Vidas Secas',
    author: 'Graciliano Ramos',
    isbn: '978-8501012074',
    synopsis: 'A travessia de Fabiano e sua família pelo sertão nordestino em um dos maiores clássicos brasileiros.',
    genre: 'Literatura Brasileira',
    coverGradient: 'from-emerald-700 via-teal-800 to-slate-900',
    coverUrl: '/covers/vidas-secas.png',
  },
  {
    id: 'quarto-de-despejo',
    title: 'Quarto de Despejo',
    author: 'Carolina Maria de Jesus',
    isbn: '978-8508171279',
    synopsis: 'O diário real, potente e inesquecível de Carolina Maria de Jesus na favela do Canindé.',
    genre: 'Memórias / Diário',
    coverGradient: 'from-slate-600 via-slate-800 to-slate-900',
    coverUrl: '/covers/quarto-de-despejo.png',
  },
  {
    id: 'a-hora-da-estrela',
    title: 'A Hora da Estrela',
    author: 'Clarice Lispector',
    isbn: '978-8532508126',
    synopsis: 'A delicada e intensa história de Macabéa, narrada por Rodrigo S. M., obra-prima de Clarice Lispector.',
    genre: 'Literatura Brasileira',
    coverGradient: 'from-amber-600 via-yellow-800 to-stone-900',
    coverUrl: '/covers/a-hora-da-estrela.png',
  },
  {
    id: 'o-pequeno-principe',
    title: 'O Pequeno Príncipe',
    author: 'Antoine de Saint-Exupéry',
    isbn: '978-8522031443',
    synopsis: 'Uma fábula poética sobre amizade, afeto e aquilo que é essencial e invisível aos olhos.',
    genre: 'Clássico',
    coverGradient: 'from-sky-600 via-blue-800 to-slate-900',
    coverUrl: '/covers/o-pequeno-principe.png',
  },
]

export const INITIAL_COPIES: AvailableCopy[] = [
  {
    id: 'copy-1',
    workId: 'o-avesso-da-pele',
    title: 'O avesso da pele',
    author: 'Jeferson Tenório',
    isbn: '978-8535933383',
    ownerId: 'p-ana-souza',
    ownerName: 'Ana Souza',
    modality: 'Empréstimo',
    condition: 'Muito bom estado',
    city: 'São Paulo',
    neighborhood: 'Pinheiros',
    groupIds: ['leitores-de-pinheiros', 'entre-paginas'],
    coverGradient: 'from-amber-700 via-orange-800 to-stone-900',
    coverUrl: '/covers/o-avesso-da-pele.png',
  },
  {
    id: 'copy-2',
    workId: 'o-avesso-da-pele',
    title: 'O avesso da pele',
    author: 'Jeferson Tenório',
    isbn: '978-8535933383',
    ownerId: 'p-rafael-lima',
    ownerName: 'Rafael Lima',
    modality: 'Empréstimo',
    condition: 'Como novo',
    city: 'São Paulo',
    neighborhood: 'Pinheiros',
    groupIds: ['leitores-de-pinheiros'],
    coverGradient: 'from-amber-700 via-orange-800 to-stone-900',
    coverUrl: '/covers/o-avesso-da-pele.png',
  },
  {
    id: 'copy-3',
    workId: 'o-avesso-da-pele',
    title: 'O avesso da pele',
    author: 'Jeferson Tenório',
    isbn: '978-8535933383',
    ownerId: 'p-bia-martins',
    ownerName: 'Bia Martins',
    modality: 'Empréstimo',
    condition: 'Bom estado',
    city: 'São Paulo',
    neighborhood: 'Pinheiros',
    groupIds: ['leitores-de-pinheiros'],
    coverGradient: 'from-amber-700 via-orange-800 to-stone-900',
    coverUrl: '/covers/o-avesso-da-pele.png',
  },
  {
    id: 'copy-4',
    workId: 'vidas-secas',
    title: 'Vidas Secas',
    author: 'Graciliano Ramos',
    isbn: '978-8501012074',
    ownerId: 'p-ana-beatriz',
    ownerName: 'Ana Beatriz Costa',
    modality: 'Troca',
    condition: 'Como novo',
    city: 'São Paulo',
    neighborhood: 'Vila Madalena',
    groupIds: ['entre-paginas'],
    coverGradient: 'from-emerald-700 via-teal-800 to-slate-900',
    coverUrl: '/covers/vidas-secas.png',
  },
  {
    id: 'copy-5',
    workId: 'quarto-de-despejo',
    title: 'Quarto de Despejo',
    author: 'Carolina Maria de Jesus',
    isbn: '978-8508171279',
    ownerId: 'p-lucas-ferreira',
    ownerName: 'Lucas Ferreira',
    modality: 'Doação',
    condition: 'Bom estado',
    city: 'São Paulo',
    neighborhood: 'Perdizes',
    groupIds: ['classicos-em-companhia'],
    coverGradient: 'from-slate-600 via-slate-800 to-slate-900',
    coverUrl: '/covers/quarto-de-despejo.png',
  },
  {
    id: 'copy-6',
    workId: 'a-hora-da-estrela',
    title: 'A Hora da Estrela',
    author: 'Clarice Lispector',
    isbn: '978-8532508126',
    ownerId: 'p-ana-paula',
    ownerName: 'Ana Paula Ribeiro',
    modality: 'Troca',
    condition: 'Muito bom estado',
    city: 'São Paulo',
    neighborhood: 'Perdizes',
    groupIds: ['entre-paginas'],
    coverGradient: 'from-amber-600 via-yellow-800 to-stone-900',
    coverUrl: '/covers/a-hora-da-estrela.png',
  },
  {
    id: 'copy-7',
    workId: 'o-pequeno-principe',
    title: 'O Pequeno Príncipe',
    author: 'Antoine de Saint-Exupéry',
    isbn: '978-8522031443',
    ownerId: 'p-ana-souza',
    ownerName: 'Ana Souza',
    modality: 'Doação',
    condition: 'Como novo',
    city: 'Belém',
    neighborhood: 'Nazaré',
    groupIds: ['entre-paginas'],
    coverGradient: 'from-sky-600 via-blue-800 to-slate-900',
    coverUrl: '/covers/o-pequeno-principe.png',
  },
]

const DEFAULT_PEOPLE: PersonProfile[] = [
  {
    id: 'p-ana-souza',
    name: 'Ana Souza',
    username: '@anasouza',
    email: 'ana.souza@bookmatch.app',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    bio: 'Literatura brasileira contemporânea, poesia e cafés tranquilos.',
    booksCount: 14,
    genres: ['Literatura Brasileira', 'Poesia'],
    isFollowing: true,
    avatarBg: 'from-amber-500 to-amber-700',
  },
  {
    id: 'p-ana-beatriz',
    name: 'Ana Beatriz Costa',
    username: '@anabeatriz',
    email: 'ana.beatriz@bookmatch.app',
    neighborhood: 'Vila Madalena',
    city: 'São Paulo',
    bio: 'Apaixonada por romances contemporâneos e clubes de leitura.',
    booksCount: 9,
    genres: ['Romance', 'Ficção'],
    isFollowing: false,
    avatarBg: 'from-rose-500 to-pink-700',
  },
  {
    id: 'p-ana-paula',
    name: 'Ana Paula Ribeiro',
    username: '@anapaula',
    email: 'ana.paula@bookmatch.app',
    neighborhood: 'Perdizes',
    city: 'São Paulo',
    bio: 'Leitora de realismo mágico, ensaios e clássicos latino-americanos.',
    booksCount: 18,
    genres: ['Realismo Mágico', 'Ensaios'],
    isFollowing: false,
    avatarBg: 'from-indigo-500 to-purple-700',
  },
  {
    id: 'p-rafael-lima',
    name: 'Rafael Lima',
    username: '@rafaellima',
    email: 'rafael.lima@bookmatch.app',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    bio: 'Ficção científica, história do Brasil e trocas presenciais.',
    booksCount: 22,
    genres: ['Ficção Científica', 'História'],
    isFollowing: true,
    avatarBg: 'from-teal-500 to-emerald-700',
  },
  {
    id: 'p-bia-martins',
    name: 'Bia Martins',
    username: '@biamartins',
    email: 'bia.martins@bookmatch.app',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    bio: 'Não-ficção, crônicas e boas indicações literárias.',
    booksCount: 11,
    genres: ['Crônicas', 'Não-ficção'],
    isFollowing: true,
    avatarBg: 'from-cyan-500 to-blue-700',
  },
  {
    id: 'p-lucas-ferreira',
    name: 'Lucas Ferreira',
    username: '@lucasferreira',
    email: 'lucas.ferreira@bookmatch.app',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    bio: 'Clássicos universais, quadrinhos e suspense.',
    booksCount: 27,
    genres: ['Clássicos', 'Suspense'],
    isFollowing: false,
    avatarBg: 'from-sky-500 to-indigo-700',
  },
  {
    id: 'p-lucas-almeida',
    name: 'Lucas Almeida',
    username: '@lucasalmeida',
    email: 'lucas.almeida@bookmatch.app',
    neighborhood: 'Vila Madalena',
    city: 'São Paulo',
    bio: 'Filosofia, biografias e literatura contemporânea.',
    booksCount: 7,
    genres: ['Filosofia', 'Biografias'],
    isFollowing: false,
    avatarBg: 'from-emerald-500 to-teal-700',
  },
]

function getCurrentUserName(): string {
  try {
    const raw = localStorage.getItem('bm_user')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed.name) return parsed.name
    }
  } catch {
    // ignore
  }
  return 'Usuário Teste'
}

function getCurrentUserEmail(): string {
  try {
    const raw = localStorage.getItem('bm_user')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed.email) return parsed.email
    }
  } catch {
    // ignore
  }
  return 'leitor@bookmatch.com'
}

function getDefaultGroups(): ReadingGroup[] {
  const userName = getCurrentUserName()
  const userEmail = getCurrentUserEmail()

  return [
    {
      id: 'leitores-de-pinheiros',
      name: 'Leitores de Pinheiros',
      description: 'Literatura brasileira e boas conversas entre vizinhos.',
      longDescription:
        'Compartilhamos leituras brasileiras e as histórias que nos aproximam. Cada leitor escolhe quais exemplares quer compartilhar.',
      city: 'São Paulo',
      bannerGradient: 'from-turquoise to-navy',
      isMember: true,
      isAdmin: true,
      inviteCode: 'pinheiros-demo',
      members: [
        { id: 'current-user', name: userName, email: userEmail, role: 'admin', isCurrentUser: true },
        { id: 'p-ana-souza', name: 'Ana Souza', email: 'ana.souza@bookmatch.app', role: 'member' },
        { id: 'p-rafael-lima', name: 'Rafael Lima', email: 'rafael.lima@bookmatch.app', role: 'member' },
        { id: 'p-bia-martins', name: 'Bia Martins', email: 'bia.martins@bookmatch.app', role: 'member' },
      ],
    },
    {
      id: 'entre-paginas',
      name: 'Entre páginas',
      description: 'Ficção e descobertas para compartilhar.',
      longDescription:
        'Roda de leitura aberta para ficção contemporânea, contos e descobertas literárias entre amigos.',
      city: 'São Paulo',
      bannerGradient: 'from-amber-600 to-stone-900',
      isMember: true,
      isAdmin: false,
      inviteCode: 'entre-paginas-sp',
      members: [
        { id: 'p-ana-beatriz', name: 'Ana Beatriz Costa', email: 'ana.beatriz@bookmatch.app', role: 'admin' },
        { id: 'current-user', name: userName, email: userEmail, role: 'member', isCurrentUser: true },
        { id: 'p-ana-souza', name: 'Ana Souza', email: 'ana.souza@bookmatch.app', role: 'member' },
        { id: 'p-ana-paula', name: 'Ana Paula Ribeiro', email: 'ana.paula@bookmatch.app', role: 'member' },
      ],
    },
    {
      id: 'classicos-em-companhia',
      name: 'Clássicos em companhia',
      description: 'Um espaço para redescobrir grandes histórias.',
      longDescription:
        'Um espaço para redescobrir clássicos e compartilhar leituras com outras pessoas.',
      city: 'São Paulo',
      bannerGradient: 'from-indigo-700 to-slate-900',
      isMember: false,
      isAdmin: false,
      inviteCode: 'classicos-companhia',
      members: [
        { id: 'p-lucas-ferreira', name: 'Lucas Ferreira', email: 'lucas.ferreira@bookmatch.app', role: 'admin' },
        { id: 'p-ana-souza', name: 'Ana Souza', email: 'ana.souza@bookmatch.app', role: 'member' },
        { id: 'p-rafael-lima', name: 'Rafael Lima', email: 'rafael.lima@bookmatch.app', role: 'member' },
      ],
    },
  ]
}

const DEFAULT_INVITES: GroupInvite[] = [
  {
    id: 'inv-classicos',
    groupId: 'classicos-em-companhia',
    groupName: 'Clássicos em companhia',
    groupDescription:
      'Um espaço para redescobrir grandes histórias, compartilhar leituras e aproximar leitores.',
    groupMembersCount: 9,
    inviterName: 'Lucas Ferreira',
    status: 'pending',
  },
]

const DEFAULT_REVIEWS: WorkReview[] = [
  {
    id: 'rev-1',
    workId: 'o-avesso-da-pele',
    authorName: 'Ana Souza',
    rating: 5,
    text: 'Uma leitura marcante sobre afeto e memória. Fiquei pensando nos personagens depois da última página.',
    updatedAt: 'há 3 dias',
  },
  {
    id: 'rev-2',
    workId: 'o-avesso-da-pele',
    authorName: 'Rafael Lima',
    rating: 4,
    text: 'Uma narrativa sensível, que me fez olhar de outro jeito para histórias do cotidiano.',
    updatedAt: 'há 1 semana',
  },
  {
    id: 'rev-3',
    workId: 'o-avesso-da-pele',
    authorName: 'Bia Martins',
    rating: 5,
    text: 'A escrita é delicada e potente. Uma história que merece ser compartilhada.',
    updatedAt: 'há 2 semanas',
  },
  {
    id: 'rev-4',
    workId: 'torto-arado',
    authorName: 'Ana Souza',
    rating: 5,
    text: 'Envolvente do começo ao fim. Um dos grandes romances brasileiros recentes.',
    updatedAt: 'há 5 dias',
  },
]

export const DEFAULT_SEARCH_FILTERS: SearchFilters = {
  modality: 'Todas',
  peopleScope: 'all',
  groupId: 'all',
  city: '',
  neighborhood: '',
}

export const Sprint2Storage = {
  // --- Pessoas (M4) ---
  getPeople(): PersonProfile[] {
    try {
      const saved = localStorage.getItem(KEYS.PEOPLE)
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore
    }
    const isNew = localStorage.getItem('bm_is_veteran_user') !== 'true'
    const initial = DEFAULT_PEOPLE.map((p) => ({
      ...p,
      isFollowing: isNew ? false : p.isFollowing,
    }))
    localStorage.setItem(KEYS.PEOPLE, JSON.stringify(initial))
    return initial
  },

  savePeople(people: PersonProfile[]) {
    localStorage.setItem(KEYS.PEOPLE, JSON.stringify(people))
  },

  toggleFollow(personId: string): PersonProfile[] {
    const people = this.getPeople().map((p) =>
      p.id === personId ? { ...p, isFollowing: !p.isFollowing } : p
    )
    this.savePeople(people)
    return people
  },

  // --- Grupos (M5) ---
  getGroups(): ReadingGroup[] {
    try {
      const saved = localStorage.getItem(KEYS.GROUPS)
      if (saved) {
        const parsed: ReadingGroup[] = JSON.parse(saved)
        // Mantém nome do usuário atual sincronizado
        const userName = getCurrentUserName()
        return parsed.map((g) => ({
          ...g,
          members: g.members.map((m) => (m.isCurrentUser ? { ...m, name: userName } : m)),
        }))
      }
    } catch {
      // ignore
    }
    const initial = getDefaultGroups()
    localStorage.setItem(KEYS.GROUPS, JSON.stringify(initial))
    return initial
  },

  saveGroups(groups: ReadingGroup[]) {
    localStorage.setItem(KEYS.GROUPS, JSON.stringify(groups))
  },

  getGroupById(id: string): ReadingGroup | undefined {
    return this.getGroups().find((g) => g.id === id)
  },

  createGroup(data: { name: string; description: string; photoUrl?: string }): ReadingGroup {
    const groups = this.getGroups()
    const slug =
      data.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `grupo-${Date.now()}`

    const newGroup: ReadingGroup = {
      id: `${slug}-${Date.now().toString().slice(-4)}`,
      name: data.name.trim(),
      description: data.description.trim(),
      longDescription: data.description.trim(),
      city: 'São Paulo',
      photoUrl: data.photoUrl,
      bannerGradient: 'from-turquoise to-teal-900',
      isMember: true,
      isAdmin: true,
      inviteCode: `${slug}-convite`,
      members: [
        {
          id: 'current-user',
          name: getCurrentUserName(),
          email: getCurrentUserEmail(),
          role: 'admin',
          isCurrentUser: true,
        },
      ],
    }

    this.saveGroups([newGroup, ...groups])
    return newGroup
  },

  removeMember(groupId: string, memberId: string): ReadingGroup | undefined {
    const groups = this.getGroups().map((g) => {
      if (g.id !== groupId) return g
      return {
        ...g,
        members: g.members.filter((m) => m.id !== memberId || m.role === 'admin'),
      }
    })
    this.saveGroups(groups)
    return groups.find((g) => g.id === groupId)
  },

  // --- Convites (M5-02 / M5-03) ---
  getInvites(): GroupInvite[] {
    try {
      const saved = localStorage.getItem(KEYS.INVITES)
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore
    }
    localStorage.setItem(KEYS.INVITES, JSON.stringify(DEFAULT_INVITES))
    return DEFAULT_INVITES
  },

  saveInvites(invites: GroupInvite[]) {
    localStorage.setItem(KEYS.INVITES, JSON.stringify(invites))
  },

  respondInvite(inviteId: string, decision: 'accepted' | 'declined'): GroupInvite | undefined {
    const invites = this.getInvites()
    let target: GroupInvite | undefined
    const updated = invites.map((inv) => {
      if (inv.id === inviteId) {
        target = { ...inv, status: decision }
        return target
      }
      return inv
    })
    this.saveInvites(updated)

    if (target && decision === 'accepted') {
      const groupId = target.groupId
      const groups = this.getGroups().map((g) => {
        if (g.id !== groupId) return g
        const alreadyIn = g.members.some((m) => m.isCurrentUser)
        return {
          ...g,
          isMember: true,
          members: alreadyIn
            ? g.members
            : [
                ...g.members,
                {
                  id: 'current-user',
                  name: getCurrentUserName(),
                  email: getCurrentUserEmail(),
                  role: 'member' as const,
                  isCurrentUser: true,
                },
              ],
        }
      })
      this.saveGroups(groups)
    }

    return target
  },

  getSentInvites(groupId: string): string[] {
    try {
      const saved = localStorage.getItem(KEYS.SENT_INVITES)
      const map: Record<string, string[]> = saved ? JSON.parse(saved) : { 'leitores-de-pinheiros': ['p-lucas-almeida'] }
      return map[groupId] || []
    } catch {
      return []
    }
  },

  sendInvite(groupId: string, personId: string): string[] {
    let map: Record<string, string[]> = { 'leitores-de-pinheiros': ['p-lucas-almeida'] }
    try {
      const saved = localStorage.getItem(KEYS.SENT_INVITES)
      if (saved) map = JSON.parse(saved)
    } catch {
      // ignore
    }
    const current = map[groupId] || []
    if (!current.includes(personId)) {
      map[groupId] = [...current, personId]
    }
    localStorage.setItem(KEYS.SENT_INVITES, JSON.stringify(map))
    return map[groupId]
  },

  // --- Obras & Avaliações (M9) ---
  getWorkById(workId: string): WorkItem {
    return INITIAL_WORKS.find((w) => w.id === workId) || INITIAL_WORKS[0]
  },

  getReviews(workId?: string): WorkReview[] {
    let all: WorkReview[] = DEFAULT_REVIEWS
    try {
      const saved = localStorage.getItem(KEYS.REVIEWS)
      if (saved) {
        all = JSON.parse(saved)
      } else {
        localStorage.setItem(KEYS.REVIEWS, JSON.stringify(DEFAULT_REVIEWS))
      }
    } catch {
      // ignore
    }
    return workId ? all.filter((r) => r.workId === workId) : all
  },

  getUserReviewForWork(workId: string): WorkReview | undefined {
    return this.getReviews(workId).find((r) => r.isCurrentUser)
  },

  upsertReview(workId: string, rating: number, text: string): WorkReview {
    const all = this.getReviews()
    const existingIdx = all.findIndex((r) => r.workId === workId && r.isCurrentUser)
    const review: WorkReview = {
      id: existingIdx >= 0 ? all[existingIdx].id : `rev-user-${Date.now()}`,
      workId,
      authorName: getCurrentUserName(),
      isCurrentUser: true,
      rating,
      text: text.trim(),
      updatedAt: 'agora mesmo',
    }
    if (existingIdx >= 0) {
      all[existingIdx] = review
    } else {
      all.unshift(review)
    }
    localStorage.setItem(KEYS.REVIEWS, JSON.stringify(all))
    return review
  },

  getCopiesForGroup(groupId: string): AvailableCopy[] {
    const group = this.getGroupById(groupId)
    if (!group) return []
    const memberIds = new Set(group.members.map((m) => m.id))
    return INITIAL_COPIES.filter(
      (c) => c.groupIds.includes(groupId) && memberIds.has(c.ownerId)
    )
  },

  // --- Filtros de Busca (M3-02) ---
  getSearchFilters(): SearchFilters {
    try {
      const saved = localStorage.getItem(KEYS.SEARCH_FILTERS)
      if (saved) return { ...DEFAULT_SEARCH_FILTERS, ...JSON.parse(saved) }
    } catch {
      // ignore
    }
    return { ...DEFAULT_SEARCH_FILTERS }
  },

  saveSearchFilters(filters: SearchFilters) {
    localStorage.setItem(KEYS.SEARCH_FILTERS, JSON.stringify(filters))
  },

  clearSearchFilters(): SearchFilters {
    localStorage.setItem(KEYS.SEARCH_FILTERS, JSON.stringify(DEFAULT_SEARCH_FILTERS))
    return { ...DEFAULT_SEARCH_FILTERS }
  },
}
