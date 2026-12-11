import { SlidersHorizontal } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import {
  distanceOptionsKm,
  useDiscoveryFilters,
  type DistanceKm,
} from '../use-discovery-filters'

/** Botão de filtros do cabeçalho, mostrado na tela Descobrir. */
export function DiscoveryFilters() {
  const { distanceKm, setDistanceKm } = useDiscoveryFilters()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            className="size-11 rounded-full bg-background dark:border-border dark:bg-background dark:hover:bg-muted"
            variant="outline"
            size="icon-lg"
            aria-label={`Filtros. Distância máxima: ${distanceKm} km`}
            title="Filtros"
          />
        }
      >
        <SlidersHorizontal className="size-4.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-52" align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Distância máxima</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={distanceKm}
            onValueChange={(value) => setDistanceKm(value as DistanceKm)}
          >
            {distanceOptionsKm.map((option) => (
              <DropdownMenuRadioItem value={option} key={option}>
                Até {option} km
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
