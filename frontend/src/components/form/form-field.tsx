import { useId, useRef, type ComponentProps, type ReactNode } from 'react'
import {
  Controller,
  type Control,
  type FieldPath,
  type RefCallBack,
  type FieldValues,
} from 'react-hook-form'
import { cn } from 'cn'

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type FormFieldOption = {
  value: string
  label: string
  disabled?: boolean
}

/** Item escolhido num campo com busca: o valor do campo no formulário. */
export type FormFieldComboboxItem = {
  value: string
  label: string
}

type BaseFormFieldProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformedValues,
> = {
  control: Control<TFieldValues, unknown, TTransformedValues>
  name: TName
  label?: ReactNode
  description?: ReactNode
  className?: string
  labelClassName?: string
  fieldClassName?: string
  descriptionClassName?: string
  errorClassName?: string
  /** Ícone exibido antes da mensagem de erro. */
  errorIcon?: ReactNode
}

type InputFieldProps = {
  as?: 'input'
  endAdornment?: ReactNode
} & Omit<
  ComponentProps<typeof Input>,
  'name' | 'value' | 'defaultValue' | 'onChange' | 'onBlur' | 'className'
>

type TextareaFieldProps = { as: 'textarea' } & Omit<
  ComponentProps<'textarea'>,
  'name' | 'value' | 'defaultValue' | 'onChange' | 'onBlur' | 'className'
>
type CheckboxGroupFieldProps = {
  as: 'checkbox-group'
  options: readonly FormFieldOption[]
  disabled?: boolean
  id?: string
}

type SelectFieldProps = {
  as: 'select'
  options: readonly FormFieldOption[]
  /** Texto exibido enquanto nada foi escolhido. */
  placeholder?: ReactNode
  /** Classes do painel flutuante e de cada opção do select. */
  contentClassName?: string
  itemClassName?: string
  id?: string
  disabled?: boolean
  required?: boolean
  autoComplete?: string
}

type ComboboxFieldProps = {
  as: 'combobox'
  /** Sugestões atuais. O filtro é feito por quem fornece os itens. */
  items: readonly FormFieldComboboxItem[]
  /** Texto digitado, controlado por quem busca as sugestões. */
  inputValue: string
  onInputValueChange: (value: string) => void
  /** Mensagem exibida quando não há sugestões (vazio, carregando, erro). */
  emptyMessage?: ReactNode
  placeholder?: string
  /** Classes do painel flutuante e de cada sugestão. */
  contentClassName?: string
  itemClassName?: string
  id?: string
  disabled?: boolean
  autoComplete?: string
}

export type FormFieldProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
> = BaseFormFieldProps<TFieldValues, TName, TTransformedValues> &
  (
    | InputFieldProps
    | TextareaFieldProps
    | CheckboxGroupFieldProps
    | SelectFieldProps
    | ComboboxFieldProps
  )

/**
 * Campo de formulário controlado pelo react-hook-form.
 *
 * `name` é tipado a partir do schema usado em `useZodForm`, e a mensagem de
 * erro exibida é a definida no próprio schema do Zod.
 */
export function FormField<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>(props: FormFieldProps<TFieldValues, TName, TTransformedValues>) {
  const generatedId = useId()
  const {
    control,
    name,
    label,
    description,
    className,
    labelClassName,
    fieldClassName,
    descriptionClassName,
    errorClassName,
    errorIcon,
    ...fieldProps
  } = props

  const id = fieldProps.id ?? generatedId
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const errorMessage = fieldState.error?.message
        const describedBy =
          [description ? descriptionId : null, errorMessage ? errorId : null]
            .filter(Boolean)
            .join(' ') || undefined

        const controlProps: ControlProps = {
          id,
          name: field.name,
          value: field.value,
          onChange: field.onChange,
          onBlur: field.onBlur,
          controlRef: field.ref,
          fieldDisabled: field.disabled,
          invalid: fieldState.invalid,
          describedBy,
          className: fieldClassName,
        }

        return (
          <div
            data-slot="form-field"
            data-invalid={fieldState.invalid || undefined}
            className={cn('grid gap-2', className)}
          >
            {label ? (
              <Label id={`${id}-label`} htmlFor={id} className={labelClassName}>
                {label}
              </Label>
            ) : null}

            {fieldProps.as === 'textarea' ? (
              <TextareaControl {...fieldProps} {...controlProps} />
            ) : fieldProps.as === 'checkbox-group' ? (
              <CheckboxGroupControl
                {...fieldProps}
                {...controlProps}
                labelledBy={label ? `${id}-label` : undefined}
              />
            ) : fieldProps.as === 'select' ? (
              <SelectControl {...fieldProps} {...controlProps} />
            ) : fieldProps.as === 'combobox' ? (
              <ComboboxControl {...fieldProps} {...controlProps} />
            ) : (
              <InputControl {...fieldProps} {...controlProps} />
            )}

            {description ? (
              <p
                id={descriptionId}
                className={cn(
                  'text-xs text-muted-foreground',
                  descriptionClassName,
                )}
              >
                {description}
              </p>
            ) : null}

            {errorMessage ? (
              <p
                id={errorId}
                role="alert"
                className={cn('text-xs text-destructive', errorClassName)}
              >
                {errorIcon}
                {errorMessage}
              </p>
            ) : null}
          </div>
        )
      }}
    />
  )
}

type ControlProps = {
  id: string
  name: string
  value: unknown
  onChange: (value: unknown) => void
  onBlur: () => void
  controlRef: RefCallBack
  fieldDisabled: boolean | undefined
  invalid: boolean
  describedBy: string | undefined
  className: string | undefined
}

function InputControl({
  id,
  name,
  value,
  onChange,
  onBlur,
  controlRef,
  fieldDisabled,
  invalid,
  describedBy,
  className,
  as: _as,
  endAdornment,
  disabled,
  ...props
}: InputFieldProps & ControlProps) {
  if (props.type === 'checkbox') {
    return (
      <Input
        {...props}
        id={id}
        ref={controlRef}
        name={name}
        checked={Boolean(value)}
        onChange={(event) => onChange(event.target.checked)}
        onBlur={onBlur}
        disabled={fieldDisabled || disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={className}
      />
    )
  }

  const input = (
    <Input
      {...props}
      id={id}
      ref={controlRef}
      name={name}
      value={(value as string | number | undefined) ?? ''}
      onChange={onChange}
      onBlur={onBlur}
      disabled={fieldDisabled || disabled}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={className}
    />
  )

  if (!endAdornment) return input

  return (
    <div className="relative">
      {input}
      {endAdornment}
    </div>
  )
}

function SelectControl({
  id,
  name,
  value,
  onChange,
  onBlur,
  controlRef,
  fieldDisabled,
  invalid,
  describedBy,
  className,
  options,
  placeholder,
  contentClassName,
  itemClassName,
  disabled,
  required,
  autoComplete,
}: SelectFieldProps & ControlProps) {
  const portalContainerRef = useRef<HTMLDivElement>(null)

  return (
    <div ref={portalContainerRef} className="contents">
      <Select
        items={options}
        name={name}
        value={(value as string | undefined) || null}
        onValueChange={(nextValue) => onChange(nextValue ?? '')}
        onOpenChange={(open) => {
          if (!open) onBlur()
        }}
        disabled={fieldDisabled || disabled}
        required={required}
        autoComplete={autoComplete}
      >
        <SelectTrigger
          id={id}
          ref={controlRef}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn('w-full', className)}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent
          align="start"
          alignItemWithTrigger={false}
          sideOffset={6}
          portalContainer={portalContainerRef}
          className={contentClassName}
        >
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className={itemClassName}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/**
 * Campo com busca: só aceita um item escolhido da lista. O valor do campo é o
 * item escolhido ou `null`; digitar não altera o valor.
 */
function ComboboxControl({
  id,
  value,
  onChange,
  onBlur,
  controlRef,
  fieldDisabled,
  invalid,
  describedBy,
  className,
  items,
  inputValue,
  onInputValueChange,
  emptyMessage,
  placeholder,
  contentClassName,
  itemClassName,
  disabled,
  autoComplete,
}: ComboboxFieldProps & ControlProps) {
  const portalContainerRef = useRef<HTMLDivElement>(null)
  const isDisabled = fieldDisabled || disabled

  return (
    <div ref={portalContainerRef} className="contents">
      <Combobox<FormFieldComboboxItem>
        items={items}
        filter={null}
        value={(value as FormFieldComboboxItem | null | undefined) ?? null}
        onValueChange={(nextValue) => onChange(nextValue ?? null)}
        inputValue={inputValue}
        onInputValueChange={(nextInputValue) =>
          onInputValueChange(nextInputValue)
        }
        onOpenChange={(open) => {
          if (!open) onBlur()
        }}
        itemToStringLabel={(item) => item.label}
        isItemEqualToValue={(item, selected) => item.value === selected.value}
        autoComplete={autoComplete}
        disabled={isDisabled}
      >
        <ComboboxInput
          id={id}
          ref={controlRef}
          placeholder={placeholder}
          disabled={isDisabled}
          showTrigger={false}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={className}
        />
        <ComboboxContent
          portalContainer={portalContainerRef}
          className={contentClassName}
        >
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          <ComboboxList>
            {(item: FormFieldComboboxItem) => (
              <ComboboxItem
                key={item.value}
                value={item}
                className={itemClassName}
              >
                {item.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}

function TextareaControl({
  id,
  name,
  value,
  onChange,
  onBlur,
  controlRef,
  fieldDisabled,
  invalid,
  describedBy,
  className,
  as: _as,
  disabled,
  ...props
}: TextareaFieldProps & ControlProps) {
  return (
    <textarea
      {...props}
      id={id}
      name={name}
      ref={controlRef}
      value={(value as string) ?? ''}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      disabled={fieldDisabled || disabled}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cn(
        'min-h-28 w-full resize-y rounded-xl border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60',
        className,
      )}
    />
  )
}
function CheckboxGroupControl({
  id,
  name,
  value,
  onChange,
  onBlur,
  controlRef,
  fieldDisabled,
  invalid,
  describedBy,
  className,
  options,
  disabled,
  labelledBy,
}: CheckboxGroupFieldProps & ControlProps & { labelledBy?: string }) {
  const selected = (value as string[]) ?? []
  return (
    <div
      id={id}
      role="group"
      aria-labelledby={labelledBy}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cn('flex flex-wrap gap-2', className)}
    >
      {options.map((option, index) => (
        <label
          key={option.value}
          className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border bg-card px-3 py-2 text-sm has-checked:border-brand-teal has-checked:bg-brand-mint has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-default has-disabled:opacity-50"
        >
          <input
            type="checkbox"
            name={name}
            ref={index === 0 ? controlRef : undefined}
            value={option.value}
            checked={selected.includes(option.value)}
            disabled={fieldDisabled || disabled || option.disabled}
            onBlur={onBlur}
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? [...selected, option.value]
                  : selected.filter((id) => id !== option.value),
              )
            }
            className="size-4 accent-brand-teal"
          />
          {option.label}
        </label>
      ))}
    </div>
  )
}
