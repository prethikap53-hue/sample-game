/**
 * Finite state machine for managing game states (menu, playing, paused, gameover).
 */
export class StateManager {
  constructor() {
    /** @type {Map<string, { enter?: (data?: any) => void, exit?: () => void, update?: (dt: number) => void, render?: (ctx: CanvasRenderingContext2D) => void }>} */
    this.states = new Map();
    this.currentName = null;
    this.currentState = null;
  }

  /**
   * Register a named state.
   * @param {string} name
   * @param {object} state
   */
  register(name, state) {
    this.states.set(name, state);
  }

  /**
   * Transition to a registered state.
   * @param {string} name
   * @param {any} [data] Optional payload passed to enter().
   */
  change(name, data = null) {
    const nextState = this.states.get(name);
    if (!nextState) {
      throw new Error(`State "${name}" is not registered.`);
    }

    if (this.currentState && typeof this.currentState.exit === 'function') {
      this.currentState.exit();
    }

    this.currentName = name;
    this.currentState = nextState;

    if (typeof this.currentState.enter === 'function') {
      this.currentState.enter(data);
    }
  }

  update(dt) {
    if (this.currentState && typeof this.currentState.update === 'function') {
      this.currentState.update(dt);
    }
  }

  render(ctx) {
    if (this.currentState && typeof this.currentState.render === 'function') {
      this.currentState.render(ctx);
    }
  }
}
