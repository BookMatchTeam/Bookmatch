import type { TermsAcceptance } from '../../entities/terms-acceptance.entity.js';
import type { User } from '../../entities/user.entity.js';
import type { CityLookupGateway } from '../../gateways/city-lookup.gateway.js';

export interface CompleteGoogleSignUpGateway extends CityLookupGateway {
  /**
   * Grava a conta e o aceite juntos. Lança `EmailAlreadyRegisteredException`
   * se o e-mail ou o subject já tiverem conta (RN-17).
   */
  createGoogleAccount(
    user: User,
    termsAcceptance: TermsAcceptance,
  ): Promise<void>;
}
