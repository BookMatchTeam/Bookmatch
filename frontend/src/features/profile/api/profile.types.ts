/** Como a pessoa que avaliou se relacionou com o dono do perfil. */
export type ReviewContext = 'trade' | 'loan' | 'donation'

export interface Review {
  id: string
  author: { id: string; name: string }
  /** Nota de 1 a 5. */
  rating: number
  context: ReviewContext
  /** Data ISO da avaliação. */
  createdAt: string
  comment: string
}

/** Quantas avaliações receberam cada nota, de 1 a 5 estrelas. */
export interface RatingCount {
  stars: number
  count: number
}

export interface Genre {
  id: string
  name: string
}

export interface WishlistBook {
  id: string
  title: string
  photo: string
}

export interface ProfileStats {
  booksCirculated: number
  /** Fração de 0 a 1 dos empréstimos devolvidos no prazo. */
  onTimeReturnRate: number
}

export interface ProfilePreferences {
  discoveryRadiusKm: number
  deliverySpotsCount: number
  notificationsEnabled: boolean
  signInMethod: 'google' | 'email'
}

/** Perfil da pessoa logada, sem os dados que já vêm da sessão. */
export interface MyProfile {
  /** Data ISO de criação da conta. */
  memberSince: string
  bio: string | null
  stats: ProfileStats
  genres: Genre[]
  wishlist: WishlistBook[]
  ratings: RatingCount[]
  /** Avaliações mais recentes. */
  reviews: Review[]
  preferences: ProfilePreferences
}

export interface ProfileAbout {
  bio: string | null
  genres: Genre[]
}
export interface UpdateProfile {
  bio: string | null
  genreIds: string[]
}
