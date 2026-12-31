import { CanvasScaler } from './engine/CanvasScaler.js';
import { GameLoop } from './engine/GameLoop.js';
import { InputHandler } from './engine/InputHandler.js';
import { StateManager } from './engine/StateManager.js';
import { GlacierTachometerGame } from './game/GlacierTachometerGame.js';

const canvas = document.getElementById('gameCanvas');
const scaler = new CanvasScaler(canvas, 1280, 720);
const input = new InputHandler(canvas, scaler);
const states = new StateManager();

let loop;
loop = new GameLoop(
  (dt) => {
    states.update(dt);
    input.endFrame();
  },
  () => {
    states.render(scaler.ctx);
  }
);

new GlacierTachometerGame({ scaler, input, states, loop });

states.change('menu');
loop.start();
