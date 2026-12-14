import { useEffect, useMemo, useRef, useState } from 'react'
import {
  useWatch,
  type Control,
  type FieldPath,
  type FieldValues,
  type PathValue,
  type UseFormSetValue,
} from 'react-hook-form'

import { FormField, type FormFieldComboboxItem } from '@/components/form'
import {
  CITY_SEARCH_MIN_LENGTH,
  useCitySearch,
  useStates,
} from '@/features/auth/api/locations.queries'
import {
  authCityFieldClassName,
  authCityItemClassName,
  authFieldErrorClassName,
  authFieldLabelClassName,
  authStateContentClassName,
  authStateFieldClassName,
  authStateItemClassName,
} from '@/features/auth/components/auth-form-styles'
import { useDebouncedValue } from '@/features/auth/hooks/use-debounced-value'

/** Espera sem digitação antes de buscar as cidades (RN-24). */
const CITY_SEARCH_DELAY_MS = 300

/** Campos que os formulários de cadastro precisam ter para usar este bloco. */
type LocationFieldValues = FieldValues & {
  state: string
  city: FormFieldComboboxItem | null
}

type LocationFieldsProps<
  TFieldValues extends LocationFieldValues,
  TTransformedValues,
> = {
  control: Control<TFieldValues, unknown, TTransformedValues>
  setValue: UseFormSetValue<TFieldValues>
  /** Prefixo dos ids dos campos, único por tela. */
  idPrefix: string
  disabled?: boolean
}

/**
 * Estado e cidade do cadastro: a pessoa escolhe o estado e depois busca a
 * cidade pelo nome, dentro desse estado (RN-22 a RN-25).
 */
export function LocationFields<
  TFieldValues extends LocationFieldValues,
  TTransformedValues,
>({
  control,
  setValue,
  idPrefix,
  disabled,
}: LocationFieldsProps<TFieldValues, TTransformedValues>) {
  const stateName = 'state' as FieldPath<TFieldValues>
  const cityName = 'city' as FieldPath<TFieldValues>
  const states = useStates()
  const state = useWatch({ control, name: stateName }) as string
  const [cityInput, setCityInput] = useState('')
  const search = useDebouncedValue(cityInput.trim(), CITY_SEARCH_DELAY_MS)
  const cities = useCitySearch(search, state)

  // Trocar o estado limpa a cidade escolhida (RN-23).
  const previousState = useRef(state)
  useEffect(() => {
    if (previousState.current === state) return

    previousState.current = state
    setCityInput('')
    setValue(cityName, null as PathValue<TFieldValues, typeof cityName>)
  }, [state, cityName, setValue])

  const stateOptions = useMemo(
    () => (states.data ?? []).map(({ uf }) => ({ value: uf, label: uf })),
    [states.data],
  )
  const searching = cityInput.trim().length >= CITY_SEARCH_MIN_LENGTH
  const cityItems = useMemo(
    () =>
      (cities.data ?? [])
        .filter(({ uf }) => uf === state)
        .map(({ id, name }) => ({ value: String(id), label: name })),
    [cities.data, state],
  )

  return (
    <div className="flex items-start gap-3">
      <FormField
        control={control}
        name={stateName}
        as="select"
        id={`${idPrefix}-state`}
        className="w-[104px] flex-none"
        label="Estado"
        placeholder="UF"
        options={stateOptions}
        autoComplete="address-level1"
        disabled={disabled || stateOptions.length === 0}
        description={
          states.isError ? 'Não foi possível carregar os estados.' : undefined
        }
        labelClassName={authFieldLabelClassName}
        fieldClassName={authStateFieldClassName}
        contentClassName={authStateContentClassName}
        itemClassName={authStateItemClassName}
        descriptionClassName={authFieldErrorClassName}
        errorClassName={authFieldErrorClassName}
      />
      <FormField
        control={control}
        name={cityName}
        as="combobox"
        id={`${idPrefix}-city`}
        className="min-w-0 flex-1"
        label="Cidade"
        placeholder={state ? 'Busque sua cidade' : 'Escolha o estado'}
        items={state && searching ? cityItems : []}
        inputValue={cityInput}
        onInputValueChange={setCityInput}
        emptyMessage={cityStatusMessage(cityInput, search, cities)}
        autoComplete="off"
        disabled={disabled || !state}
        labelClassName={authFieldLabelClassName}
        fieldClassName={authCityFieldClassName}
        contentClassName={authStateContentClassName}
        itemClassName={authCityItemClassName}
        errorClassName={authFieldErrorClassName}
      />
    </div>
  )
}

/** O que falta ou o que está acontecendo quando não há sugestões (RN-24). */
function cityStatusMessage(
  input: string,
  search: string,
  cities: { isError: boolean; isFetching: boolean; data?: unknown[] },
) {
  if (input.trim().length < CITY_SEARCH_MIN_LENGTH) {
    return 'Digite ao menos 2 letras'
  }
  if (cities.isError) return 'Não foi possível buscar as cidades'
  if (cities.isFetching || search !== input.trim()) return 'Buscando…'

  return 'Nenhuma cidade encontrada'
}
