import { PersonName } from '../../entities/vo/person-name.vo.js';
import { UnauthenticatedException } from '../../exceptions/unauthenticated.exception.js';
import type { ChangeNameGateway } from './change-name.gateway.js';
import type { ChangeNameInput } from './change-name.input.js';
import type { ChangeNameOutput } from './change-name.output.js';

export class ChangeNameUseCase {
  constructor(private readonly gateway: ChangeNameGateway) {}

  async execute(input: ChangeNameInput): Promise<ChangeNameOutput> {
    const user = await this.gateway.findUserById(input.userId);
    if (user === null || !user.canSignIn())
      throw new UnauthenticatedException();
    user.changeName(PersonName.create(input.name));
    if (!(await this.gateway.changeName(user)))
      throw new UnauthenticatedException();

    return {
      id: user.id,
      name: user.name.value,
      email: user.email.value,
      city: { id: user.city.id, name: user.city.name, uf: user.city.uf },
      profilePhotoId: user.profilePhotoId,
      profilePromptPending: user.profilePromptPending,
    };
  }
}
