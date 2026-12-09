# Login — proposta C3, tema grafite (celular)

Especificação para implementar a nova tela de login (`/entrar`) do BookMatch, já com o tema escuro grafite e a animação de troca de tema. A referência visual está nesta mesma pasta:

- `referencia-celular-dark.png`: a tela em 390px de largura, em três momentos: tema claro, tema escuro e o meio da troca de tema.
- `referencia-dark.html`: a mesma tela, com o botão de tema funcionando (ícone, círculo e abajur). Abra no navegador para ver as animações e medir. Use `?tema=escuro` na URL para abrir já no escuro.
  - **Não copie esse HTML para o código**: ele só serve para comparação.
  - A implementação deve usar os componentes e tokens do projeto.

## Objetivo

1. Trocar o layout atual do login por uma página sem card, com campos na largura toda e uma ilustração de estante no topo e no rodapé.
2. Trocar o tema escuro do azul-marinho por um **grafite**, mantendo os azuis que o tema escuro já usa em botão, links e destaques.
3. Animar a troca de tema:
   - O ícone do botão passa de **sol para lua**.
   - O tema novo **se espalha pela tela num círculo** que sai do botão.
   - No escuro, um **abajur acende** sobre o gato da estante.

A lógica da tela (envio, rotas, Google) não muda.

## Escopo

**Fazer**

- Nova página de login em `src/features/auth/sign-in/sign-in-page.tsx`, seguindo a estrutura abaixo.
- Um novo componente de casca, `src/features/auth/components/auth-page-shell.tsx`. Ele substitui o `AuthCardShell` só nessa página.
- Um novo componente decorativo, `src/features/auth/components/shelf-lamp.tsx` (o abajur).
- Os ajustes de componentes listados em "Componentes", incluindo o novo `AuthThemeToggle`.
- A troca dos valores do tema escuro e os tokens novos (ver "Tokens").

**Não fazer**

- Não alterar o layout de `AuthCardShell`, `sign-up-page.tsx` nem `recover-password-page.tsx`.
  - Cadastro e recuperação de senha continuam no layout antigo por enquanto.
  - Elas **vão** herdar as cores grafite novas, porque os tokens do tema escuro são compartilhados. Isso é de propósito.
- Não alterar rotas, `handleSubmit`, o aviso `notice` vindo do `location.state` nem o `onClick` do botão do Google.
- Não alterar as variantes `lg` e `md` existentes de `authInputVariants` e `AuthButton`, porque outras telas usam.
- Não mudar a chave do `localStorage` (`bookmatch-auth-theme`) nem a forma como o `AuthThemeProvider` guarda o tema.
- Desktop está fora do escopo do design. Acima de 480px, centralize a mesma coluna com `max-w-[440px] mx-auto`, sem card.

## Estrutura da tela (de cima para baixo)

A página ocupa a altura toda (`min-h-svh`), em coluna, fundo `bg-auth-card`. Padding lateral do conteúdo: 24px. Os dois cards ilustrados têm 16px de margem lateral.

### 1. Cabeçalho

- Linha com `justify-between`, padding `12px 24px`.
- Esquerda: logo `/brand/bookmatch-full-logo.svg` em **69 × 56px**, `alt="BookMatch"`.
- Direita: o novo `AuthThemeToggle` (ver "Botão de tema") em **44 × 44px**, no fluxo normal do cabeçalho.

### 2. Card da estante (decorativo)

- `aria-hidden="true"`, `relative`, margem `0 16px`, `rounded-3xl` (24px), fundo `bg-auth-illustration` (token novo), padding `20px 20px 0`, `overflow-hidden`.
  - O `overflow-hidden` é obrigatório: é ele que corta o fio do abajur no topo do card.
- Texto, num bloco com **`max-w-[52%]`** para não encostar no fio do abajur:
  - Linha de apoio: "EMPRÉSTIMOS, DOAÇÕES E TROCAS". 11px, peso 600, `tracking-[1.4px]`, cor `text-auth-accent`.
  - Título: "Cada livro, uma nova história." 20px, peso 600, `leading-tight`, `tracking-[-0.4px]`, cor `text-auth-ink`.
  - Com essa largura, cada texto quebra em duas linhas. É o esperado.
- Estante: uma linha de lombadas alinhadas na base (`items-end`, `justify-center`, gap 3px), nesta ordem:

| # | largura × altura | cor | observação |
|---|---|---|---|
| 1 | 20 × 62 | `#219653` | |
| 2 | 24 × 78 | `#F2994A` | |
| 3 | 17 × 56 | `#F2C94C` | |
| 4 | 22 × 72 | `#03223f` | |
| 5 | 18 × 56 | `#E6867A` | `rotate(-10deg)`, `origin-bottom-left`, `ml-[10px]` |
| 6 | **gato + abajur** (ver abaixo) | — | |
| 7 | 21 × 70 | `#17627e` | |
| 8 | 17 × 52 | `#219653` | |

- As lombadas têm cantos de 3px e uma faixa clara no topo (`box-shadow: inset 0 8px 0 rgba(255,255,255,.2)`, proporcional à altura).
  - As cores das lombadas ficam fixas nos dois temas.
- Abaixo das lombadas vem a prateleira: barra de **8px** de altura, cor `bg-auth-shelf` (token novo), que atravessa o card de ponta a ponta (`-mx-5`). Depois dela, um espaço de 14px.

**Item 6: gato com abajur**

- Um `<span>` com `relative block shrink-0 ml-1 -mb-[27px] z-10`.
  - Dentro dele vai o `<ShelfLamp />` e depois a imagem `/brand/bookmatch-login-top.svg` em **118 × 80px**, `alt=""`.
- **Importante:** o `-mb-[27px]` existe porque, dentro do SVG, a cauda fica abaixo da linha da barriga. Sem esse ajuste o gato parece flutuar acima da prateleira. Com ele, o gato senta na prateleira e a cauda passa pela frente dela.
- O abajur fica preso ao gato, e não ao card. Assim ele acompanha o gato sem nenhum cálculo em JavaScript (ver "Abajur").

**Brilho no fundo do card**

- Um `<div>` absoluto como último filho do card: `inset-x-0 bottom-0 h-[70px] pointer-events-none`.
- Fundo: `radial-gradient(60% 100% at 62% 100%, rgba(255,214,120,.22), transparent)`.
- Opacidade 0 no claro e 1 no escuro, com `transition: opacity 500ms 200ms`.

### 3. Formulário

`<form>` com padding `22px 24px 24px`, coluna, **gap de 20px** entre os blocos.

1. **Título:** `<h1>` "Bem-vindo de volta", 28px, peso 600, `tracking-[-0.6px]`. Abaixo, com 6px de distância: "Entre para ver as trocas perto de você.", 15px, `text-auth-muted`.
2. **Aviso `notice`:** se existir, mantenha a caixa atual (`role="status"`) logo abaixo do título.
3. **Campo "E-mail ou usuário":** `id="signin-identity"`, `name="identity"`, `autoComplete="username"`, placeholder "voce@exemplo.com", `required`.
4. **Campo "Senha":** `PasswordField` com `id="signin-password"`, `name="password"`, `autoComplete="current-password"`, placeholder "Sua senha", `required`.
   - O link **"Esqueci minha senha"** (`AuthTextLink` para `paths.recoverPassword`) fica **na mesma linha do rótulo "Senha"**, alinhado à direita, em 14px e peso 600, sem sublinhado.
5. **Botão "Entrar":** `type="submit"`, largura total.
6. **Divisor:** duas linhas de 1px `bg-auth-divider` com "ou" no meio (13px, `text-auth-muted`, gap 16px).
7. **Botão do Google:** texto **"Continuar com Google"**, com o mesmo `onClick` de hoje.

### 4. Rodapé

Fica no fim da página (`mt-auto`), em coluna com gap de 14px.

1. Texto centralizado: "Ainda não tem conta?" seguido do link **"Faça seu cadastro"** (`paths.signUp`, peso 600). 14px, `text-auth-muted`.
2. **Card do gato amarelo** (decorativo, `alt=""` na imagem):
   - margem `0 16px 16px`, `rounded-3xl`, fundo `bg-auth-illustration`, padding 16px por 20px, `flex items-center gap-4`.
   - Esquerda: um bloco de 116px de largura com `/brand/bookmatch-login-bottom.svg` em **104 × 64px** (`mx-1.5`, **`-mb-4`**, `relative z-10`).
     - Embaixo dele, uma prateleira curta de **6px** de altura, `rounded-[3px]`, cor `bg-auth-shelf`, só da largura do bloco. Ela **não** atravessa o card.
   - Direita, centralizado na altura do gato:
     - "Sem pagamentos." em 14px, peso 600, `text-auth-ink`.
     - Abaixo, com 4px de distância: "Combine a entrega pelo chat, em um local público." em 13px, `text-auth-label`.

## Botão de tema: sol que vira lua

Reescreva `src/features/auth/components/auth-theme-toggle.tsx`. Ele deixa de usar `Sun` e `Moon` do lucide e passa a desenhar um SVG próprio, animado só com CSS.

### Aparência

- Botão redondo de **44 × 44px**, borda 1px `border-auth-divider`, fundo `bg-auth-card`, cor `text-auth-ink`, ícone de **22px**.
- Prop `variant?: 'floating' | 'inline'`, com `'floating'` como padrão:
  - `floating`: mantém o posicionamento atual (`absolute top-[13px] right-[13px]`, 34px, ícone 17px), para as telas com `AuthCardShell`.
  - `inline`: 44px no fluxo normal, usado no cabeçalho do login.
- O ícone mostra **o tema atual**: sol no claro, lua no escuro.
  - Isso é o contrário de hoje, em que o botão mostra o tema de destino.
- `aria-label` e `title` continuam como hoje: "Ativar modo escuro" ou "Ativar modo claro".

### SVG do ícone (`viewBox="0 0 24 24"`, `aria-hidden`)

```tsx
const maskId = `theme-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

<svg viewBox="0 0 24 24" aria-hidden="true" className="overflow-visible">
  <defs>
    <mask id={maskId}>
      <rect width="24" height="24" fill="#fff" />
      <circle className="theme-icon-bite" cx="17" cy="7" r="6.5" fill="#000" />
    </mask>
  </defs>
  <circle className="theme-icon-core" cx="12" cy="12" r="8.5" fill="currentColor" mask={`url(#${maskId})`} />
  <g className="theme-icon-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
      <path key={angle} d="M12 1.5v2.6" transform={`rotate(${angle} 12 12)`} />
    ))}
  </g>
</svg>
```

O `useId` precisa ser limpo, como acima: o React gera ids com caracteres que quebram dentro de `url(#...)`.

### Animação do ícone

Coloque estas regras no `auth-theme.css`. As classes `.auth-dark` e `.auth-light` já existem na `<main>` do `AuthLayout`.

| Parte | No claro | No escuro | Transição |
|---|---|---|---|
| `.theme-icon-core` (o disco) | `scale(.55)` | `scale(1)` | `transform 500ms cubic-bezier(.34,1.56,.64,1)` |
| `.theme-icon-bite` (a "mordida" que faz a lua) | `translate(12px,-12px)` (fora do disco) | `translate(0,0)` | `transform 500ms cubic-bezier(.4,0,.2,1)` |
| `.theme-icon-rays` (os raios) | normal | `rotate(90deg) scale(0)`, `opacity: 0` | `transform 500ms cubic-bezier(.34,1.4,.64,1), opacity 300ms` |

- `.theme-icon-core` precisa de `transform-box: fill-box; transform-origin: center`.
- `.theme-icon-rays` precisa de `transform-origin: 12px 12px`.

### Troca de tema em círculo (View Transitions)

No clique, o botão não chama `toggleTheme()` direto. Ele chama a função abaixo, que pode ficar em `src/features/auth/lib/toggle-theme-with-transition.ts`:

```ts
import { flushSync } from 'react-dom'

export function toggleThemeWithTransition(
  event: React.MouseEvent<HTMLButtonElement>,
  toggleTheme: () => void,
) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!('startViewTransition' in document) || reduceMotion) {
    toggleTheme()
    return
  }

  const rect = event.currentTarget.getBoundingClientRect()
  const x = event.clientX || rect.left + rect.width / 2 // teclado: centro do botão
  const y = event.clientY || rect.top + rect.height / 2
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  )

  const transition = document.startViewTransition(() => {
    flushSync(() => toggleTheme())
  })

  transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
    )
  })
}
```

Ainda no `auth-theme.css`, desligue o cross-fade padrão do navegador. Sem isso, as duas telas se misturam em vez de o círculo cortar:

```css
::view-transition-old(root),
::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}
```

- O `flushSync` é necessário para o React aplicar a classe nova dentro do callback. Sem ele, o navegador fotografa a tela antiga duas vezes e o círculo não mostra nada.
- Navegadores sem View Transitions (Firefox antigo, por exemplo) só trocam o tema na hora. O ícone e o abajur animam do mesmo jeito.
- O `AuthThemeProvider` não muda.

## Abajur (`shelf-lamp.tsx`)

Componente decorativo, renderizado dentro do `<span>` do gato (item 6 da estante). Todas as medidas abaixo estão na referência.

**Contêiner**

- `absolute left-[45%] bottom-[calc(100%+6px)] w-[44px] -translate-x-1/2 pointer-events-none`.

**Fio**

- `<span>` absoluto: `left-1/2 bottom-full w-[2px] -ml-px h-[300px] bg-auth-shelf`.
- Ele sobe até sair do card e é cortado pelo `overflow-hidden` do card.

**Cúpula e lâmpada** (SVG 44 × 30, `viewBox="0 0 40 28"`)

```tsx
<svg viewBox="0 0 40 28" width="44" height="30" aria-hidden="true">
  <path d="M8 16 L13 0 H27 L32 16 Z" fill="var(--auth-lamp-shade)" stroke="var(--auth-shelf)" strokeWidth="2" strokeLinejoin="round" />
  <circle className="shelf-lamp-bulb" cx="20" cy="19" r="5" />
</svg>
```

**Feixe de luz**

- `<span>` absoluto: `left-1/2 top-full w-[184px] h-[150px] -ml-[92px] -mt-1`.
- `clip-path: polygon(40% 0, 60% 0, 100% 100%, 0 100%)`.
- Fundo: `linear-gradient(rgba(255,214,120,.5), rgba(255,214,120,0))`.

**Estados**

| Parte | No claro | No escuro |
|---|---|---|
| `.shelf-lamp-bulb` | `fill: #cfd8dc` (apagada) | `fill: #ffe39a`, com a animação `shelf-lamp-bulb-flicker 700ms` |
| Feixe de luz | `opacity: 0` | `opacity: 1`, com a animação `shelf-lamp-beam-flicker 700ms` |

As animações fazem a lâmpada piscar ao acender:

```css
@keyframes shelf-lamp-beam-flicker {
  0% { opacity: 0 } 12% { opacity: .9 } 20% { opacity: .1 }
  34% { opacity: 1 } 44% { opacity: .35 } 60%, 100% { opacity: 1 }
}
@keyframes shelf-lamp-bulb-flicker {
  0% { fill: #cfd8dc } 12% { fill: #ffe39a } 20% { fill: #cfd8dc } 34%, 100% { fill: #ffe39a }
}
```

- Se a página abrir já no escuro, a lâmpada pisca uma vez ao carregar. Isso é aceitável.
- Com `prefers-reduced-motion: reduce`, não há transições nem animações: o ícone, o abajur e o tema trocam na hora. Use `motion-reduce:` do Tailwind ou um `@media` no CSS.

## Componentes

| Componente | Mudança |
|---|---|
| `authInputVariants` | Nova variante de tamanho **`comfortable`**: `h-[52px] rounded-xl px-4 text-base`, com foco igual ao `lg`. |
| `AuthField` | Aceitar `size="comfortable"`. Nesse tamanho, o rótulo fica em 14px, peso 500, `text-auth-label`, com 8px até o campo. Aceitar uma prop nova, **`labelAction?: ReactNode`**, renderizada à direita do rótulo (`flex justify-between items-baseline`). |
| `PasswordField` | Repassar `labelAction` e o tamanho `comfortable`. O botão do olho tem área de toque de 44 × 44px. |
| `AuthButton` | Novo tamanho **`comfortable`**: `h-[52px] rounded-xl text-base`. Nova variante **`outline`**: fundo `bg-auth-card`, borda 1px `border-auth-divider`, `text-auth-ink`, peso 500 e o mesmo hover sutil do `social`. |
| `GoogleSignInButton` | Usar `variant="outline" size="comfortable"`, gap de 12px entre o ícone (18px) e o texto, e texto **"Continuar com Google"**. Remover o `mt-[15px]` fixo e deixar o espaçamento para quem usa o componente. |
| `AuthThemeToggle` | Ver "Botão de tema". Novo ícone, prop `variant` e troca em círculo. |
| `shelf-lamp.tsx` (novo) | Ver "Abajur". |
| `auth-page-shell.tsx` (novo) | Casca da página: cabeçalho, card da estante, `{children}` e rodapé (`footer` como prop ou slot). Usa a fonte do projeto (`font-sans`, Geist), **não** o Arial do `AuthLayout`. Aplique `font-sans` na raiz da casca, sem mexer no `AuthLayout`. |

## Tokens

### Tokens novos

Adicione os três tokens em `.auth-screen.auth-light` e `.auth-screen.auth-dark`, e exponha cada um no `@theme inline`.

| Variável | Exposta como | Claro | Escuro | Uso |
|---|---|---|---|---|
| `--auth-illustration-surface` | `--color-auth-illustration` | `#e8f7f0` | `#1d2125` | fundo dos dois cards ilustrados |
| `--auth-shelf` | `--color-auth-shelf` | `#03223f` | `#0b0c0e` | prateleiras e fio do abajur |
| `--auth-lamp-shade` | `--color-auth-lamp-shade` | `#03223f` | `#17627e` | cúpula do abajur |

### Tema escuro: de azul-marinho para grafite

Substitua os valores de `.auth-screen.auth-dark` por estes.

- Os azuis de destaque (`accent`, `link`, `primary`, `focus`) e as cores da marca **ficam como estão**.
- Muda só o que é fundo, borda e texto neutro.

| Variável | Hoje | Novo |
|---|---|---|
| `--auth-page-bg` | `#041a2c` | `#0e1012` |
| `--auth-page-surface` | `#09263d` | `#16191c` |
| `--auth-card` | `#102f49` | `#131518` |
| `--auth-surface` | `#173b56` | `#1f2327` |
| `--auth-soft-surface` | `#173e55` | `#1d2125` |
| `--auth-soft-hover` | `#183f5b` | `#262b30` |
| `--auth-social-surface` | `#183f5b` | `#1f2327` |
| `--auth-social-hover` | `#20506d` | `#262b30` |
| `--auth-success-surface` | `#173f38` | `#17302b` |
| `--auth-header` | `#0f3049` | `#16191c` |
| `--auth-ink` | `#f4f8fb` | `#f2f4f5` |
| `--auth-muted` | `#c5d6e1` | `#a3abb3` |
| `--auth-subtle` | `#a6bdcc` | `#8b949d` |
| `--auth-label` | `#d8e4eb` | `#d0d5da` |
| `--auth-border` | `#64879d` | `#5c656e` |
| `--auth-border-hover` | `#86a9be` | `#7a848d` |
| `--auth-divider` | `#365a70` | `#30353b` |
| `--auth-select-arrow` | `#c5d6e1` | `#a3abb3` |
| `--auth-accent` | `#69cfdf` | sem mudança |
| `--auth-link` | `#7bd7e5` | sem mudança |
| `--auth-primary` | `#17627e` | sem mudança |
| `--auth-primary-hover` | `#1c718f` | sem mudança |
| demais (`success-ink`, `danger`, `brand-*`, `focus*`, sombras) | — | sem mudança |

### Contraste no escuro (fundo `#131518`)

| Cor | Contraste |
|---|---|
| texto `#f2f4f5` | 16,6 |
| rótulos `#d0d5da` | 12,4 |
| links `#7bd7e5` | 11,1 |
| texto secundário `#a3abb3` | 7,9 |
| botão Entrar (branco sobre `#17627e`) | 6,8 |
| borda dos campos `#5c656e` | 3,1 |

Todos passam no WCAG AA.

### Mapeamento da referência

O tema claro não muda. Nesta tabela, quando há dois valores, o segundo é o do escuro.

| Na referência | Token |
|---|---|
| `#081c34` / `#f2f4f5` texto principal | `text-auth-ink` |
| `#607482` / `#a3abb3` texto secundário e placeholder | `text-auth-muted` |
| `#35536e` / `#d0d5da` rótulos | `text-auth-label` |
| `#087e93` / `#69cfdf` linha de apoio do card | `text-auth-accent` |
| `#05718f` / `#7bd7e5` links | `text-auth-link` |
| `#9fcaca` / `#5c656e` borda dos campos | `border-auth-border` |
| `#fbfefd` / `#1f2327` fundo dos campos | `bg-auth-surface` |
| `#d5e2e7` / `#30353b` divisores, borda do botão Google e do botão de tema | `border-auth-divider` / `bg-auth-divider` |
| `#03223f` / `#17627e` botão Entrar | `bg-auth-primary` |
| `#ffffff` / `#131518` fundo da página | `bg-auth-card` |

## Acessibilidade

- Os dois cards ilustrados são decorativos.
  - O card da estante tem `aria-hidden="true"`; o abajur fica dentro dele.
  - Todas as imagens decorativas têm `alt=""`.
- Há um único `<h1>` ("Bem-vindo de volta").
- Todo `<input>` tem `<label htmlFor>`.
- Áreas de toque de pelo menos 44px: botão de tema, olho da senha, botões e links.
- O botão de tema funciona por teclado: Enter e Espaço trocam o tema, e o círculo sai do centro do botão.
- O botão de tema mantém o `aria-label`.
- `prefers-reduced-motion` desliga todas as animações desta tela.

## Critérios de aceite

- [ ] Em 390px de largura, a tela bate com `referencia-celular-dark.png` nos dois temas (tolerância de poucos pixels).
- [ ] Os campos ocupam a largura toda, com 24px de margem lateral (342px de campo em 390px).
- [ ] O gato azul está sentado na prateleira de cima, com a cauda passando pela frente da barra.
- [ ] O gato amarelo está sentado na prateleira curta do rodapé, e essa prateleira não atravessa o card.
- [ ] O abajur fica sobre o gato azul e o fio sobe até o topo do card, sem encostar no título.
- [ ] No claro, o ícone é um sol. Ao tocar:
  - os raios giram e somem;
  - o sol vira lua crescente;
  - o tema escuro se espalha num círculo a partir do botão;
  - o abajur acende piscando.
- [ ] Ao tocar de novo, tudo volta: a lua vira sol, o círculo traz o claro e o abajur apaga.
- [ ] O tema escuro é grafite (`#131518`), sem nenhum azul-marinho, em login, cadastro e recuperação de senha.
- [ ] Com "reduzir movimento" ligado no sistema, o tema troca na hora, sem animação.
- [ ] O tema escolhido continua salvo ao recarregar a página.
- [ ] Enviar o formulário, "Esqueci minha senha", "Faça seu cadastro" e "Continuar com Google" levam aos mesmos destinos de antes.
- [ ] O layout de cadastro e de recuperação de senha continua exatamente como estava; só as cores do escuro mudam.
- [ ] `npm run lint` e `npm run build` passam sem erros.
