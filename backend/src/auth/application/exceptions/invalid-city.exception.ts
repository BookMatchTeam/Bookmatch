import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/** O `cityId` informado não é um município de `cities` (localidades RN-19). */
export class InvalidCityException extends ApplicationException {
  readonly code = 'INVALID_CITY';
  readonly kind = 'invalid_input';

  constructor() {
    super('Escolha uma cidade da lista.');
  }
}
