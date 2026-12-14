import { profilePhotoUrl } from '../../../shared/infra/http/profile-photo-url.js';
import type { SessionResponseDto } from './dto/session.response.dto.js';

/** Dados da conta logada, como as saídas de login, sessão e cadastro. */
interface SessionAccount {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly city: {
    readonly id: number;
    readonly name: string;
    readonly uf: string;
  };
  readonly profilePhotoId: string | null;
  readonly profilePromptPending: boolean;
}

/**
 * Corpo das respostas com a conta logada. O id da foto vira o endereço da
 * rota de foto do `profiles` (foto-perfil RN-15).
 */
export function toSessionResponse(account: SessionAccount): SessionResponseDto {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    city: account.city,
    profilePromptPending: account.profilePromptPending,
    photoUrl:
      account.profilePhotoId === null
        ? null
        : profilePhotoUrl(account.id, account.profilePhotoId),
  };
}
