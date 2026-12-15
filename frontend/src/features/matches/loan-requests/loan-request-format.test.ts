import { describe, expect, it } from 'vitest'

import {
  firstName,
  isNewMember,
  memberSince,
  requestTime,
} from './loan-request-format'

/** Data no fuso do aparelho, como o usuário a vê. */
function local(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
) {
  return new Date(year, month - 1, day, hour, minute, second)
}

describe('requestTime (RN-16)', () => {
  const now = local(2026, 12, 14, 15, 0)

  it.each([
    [local(2026, 12, 14, 14, 59, 30), 'agora'],
    [local(2026, 12, 14, 14, 59, 0), 'há 1 min'],
    [local(2026, 12, 14, 14, 1), 'há 59 min'],
    [local(2026, 12, 14, 13, 0), 'há 2 h'],
    [local(2026, 12, 14, 0, 0), 'há 15 h'],
    [local(2026, 12, 13, 23, 59), 'ontem'],
    [local(2026, 12, 13, 0, 0), 'ontem'],
    [local(2026, 12, 12, 23, 59), 'há 2 dias'],
    [local(2026, 11, 14, 15, 0), 'há 30 dias'],
  ])('%s → %s', (sentAt, expected) => {
    expect(requestTime(sentAt.toISOString(), now.getTime())).toBe(expected)
  })

  it('usa o dia de calendário, e não janelas de 24 h', () => {
    // 2 h antes, mas no dia anterior.
    expect(
      requestTime(
        local(2026, 12, 13, 23, 0).toISOString(),
        local(2026, 12, 14, 1, 0).getTime(),
      ),
    ).toBe('ontem')
    // 30 h antes, dois dias de calendário atrás.
    expect(
      requestTime(
        local(2026, 12, 12, 21, 0).toISOString(),
        local(2026, 12, 14, 3, 0).getTime(),
      ),
    ).toBe('há 2 dias')
  })

  it('mostra minutos mesmo quando a hora cheia já virou o dia', () => {
    expect(
      requestTime(
        local(2026, 12, 13, 23, 50).toISOString(),
        local(2026, 12, 14, 0, 5).getTime(),
      ),
    ).toBe('há 15 min')
  })

  it('trata data no futuro (relógio adiantado) como agora', () => {
    expect(
      requestTime(local(2026, 12, 14, 15, 5).toISOString(), now.getTime()),
    ).toBe('agora')
  })
})

describe('isNewMember (RN-16)', () => {
  const now = new Date('2026-12-14T15:00:00Z').getTime()

  it('é nova com menos de 30 dias de conta', () => {
    expect(isNewMember('2026-12-04T15:00:00Z', now)).toBe(true)
    expect(isNewMember('2026-11-14T15:00:01Z', now)).toBe(true)
  })

  it('não é nova a partir de 30 dias', () => {
    expect(isNewMember('2026-11-14T15:00:00Z', now)).toBe(false)
    expect(isNewMember('2025-12-14T15:00:00Z', now)).toBe(false)
  })
})

describe('textos do perfil (RN-17, RN-20)', () => {
  it('usa o primeiro nome', () => {
    expect(firstName('  Clara   Lima ')).toBe('Clara')
  })

  it('formata "desde <mês> de <ano>"', () => {
    expect(memberSince('2026-12-10T12:00:00Z')).toBe('dezembro de 2026')
  })
})
