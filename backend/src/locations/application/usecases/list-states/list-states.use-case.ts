import type { ListStatesGateway } from './list-states.gateway.js';
import type { StateOutput } from './list-states.output.js';

const byName = new Intl.Collator('pt-BR', { sensitivity: 'base' });

/** Lista os 27 estados em ordem alfabética de nome (RN-13). */
export class ListStatesUseCase {
  constructor(private readonly gateway: ListStatesGateway) {}

  async execute(): Promise<StateOutput[]> {
    const states = await this.gateway.listStates();

    return states.sort((a, b) => byName.compare(a.name, b.name));
  }
}
