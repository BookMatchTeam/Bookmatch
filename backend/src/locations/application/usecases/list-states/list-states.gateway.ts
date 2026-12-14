import type { StateOutput } from './list-states.output.js';

export interface ListStatesGateway {
  /** Todos os estados, em qualquer ordem. */
  listStates(): Promise<StateOutput[]>;
}
