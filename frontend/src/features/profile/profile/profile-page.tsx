import { Settings } from 'lucide-react'
import { Link, useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/features/auth'
import { buildApiUrl } from '@/services/api'

import { useMyProfile } from '../api/profile.queries'
import { ScreenHeader } from '../components/screen-header'
import { countRatings } from '../lib/profile-format'
import { AboutTab } from './components/about-tab'
import { ProfileHero } from './components/profile-hero'
import { ProfileStats } from './components/profile-stats'
import { ReviewsTab } from './components/reviews-tab'
import { useProfileTab, type ProfileTab } from './use-profile-tab'

const triggerClassName =
  'h-10 gap-1.5 rounded-xl px-2 text-sm font-semibold text-secondary-foreground data-active:bg-card data-active:text-foreground data-active:shadow-sm dark:text-muted-foreground dark:data-active:border-transparent dark:data-active:bg-card'

export function ProfilePage() {
  const navigate = useNavigate()
  const { tab, setTab } = useProfileTab()
  const user = useSession().data
  const profileQuery = useMyProfile()
  const profile = profileQuery.data

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pb-8">
      <ScreenHeader
        title="Meu perfil"
        fallbackTo={paths.discovery}
        action={
          <Link
            className="flex size-11 items-center justify-center rounded-full hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            to={paths.settings}
            aria-label="Ajustes da conta"
          >
            <Settings className="size-6" strokeWidth={2} />
          </Link>
        }
      />

      <div className="mt-1 flex flex-col gap-5">
        {user ? (
          <ProfileHero
            name={user.name}
            avatarSeed={user.id}
            photoUrl={
              user.photoUrl ? buildApiUrl(user.photoUrl).toString() : null
            }
            onEditPhoto={() => navigate(paths.editIdentity)}
            location={`${user.city.name}, ${user.city.uf}`}
            memberSince={profile?.memberSince}
            onEditProfile={() => navigate(paths.settings)}
          />
        ) : (
          <Skeleton className="h-80 rounded-3xl" />
        )}

        {profileQuery.isError ? (
          <div
            className="flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
            role="alert"
          >
            <p className="text-base font-semibold">
              Não foi possível carregar seu perfil
            </p>
            <p className="text-sm text-muted-foreground">
              {profileQuery.error.message}
            </p>
            <Button
              onClick={() => profileQuery.refetch()}
              disabled={profileQuery.isFetching}
            >
              {profileQuery.isFetching ? 'Tentando…' : 'Tentar novamente'}
            </Button>
          </div>
        ) : profile ? (
          <>
            <ProfileStats profile={profile} />

            <Tabs
              className="gap-4"
              value={tab}
              onValueChange={(value) => setTab(value as ProfileTab)}
            >
              <TabsList
                className="grid h-auto w-full grid-cols-2 gap-1 rounded-2xl bg-muted p-1 group-data-horizontal/tabs:h-auto"
                aria-label="Seções do perfil"
              >
                <TabsTrigger className={triggerClassName} value="about">
                  Sobre
                </TabsTrigger>
                <TabsTrigger className={triggerClassName} value="reviews">
                  Avaliações
                  <span className="text-xs text-muted-foreground">
                    {countRatings(profile.ratings)}
                  </span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="about">
                <AboutTab
                  profile={profile}
                  onEditGenres={() => navigate(paths.editAbout)}
                />
              </TabsContent>
              <TabsContent value="reviews">
                <ReviewsTab profile={profile} />
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <ProfileSkeleton />
        )}
      </div>
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div
      className="flex flex-col gap-5"
      role="status"
      aria-label="Carregando seu perfil"
    >
      <Skeleton className="h-22 rounded-2xl" />
      <Skeleton className="h-12 rounded-2xl" />
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-16 rounded-xl" />
    </div>
  )
}
