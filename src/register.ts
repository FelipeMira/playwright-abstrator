// Ponto único de entrada para projetos consumidores.
// Basta incluir este arquivo no cucumber.yml:
//
//   require:
//     - node_modules/playwright-abstrator/dist/register.js
//
// Isso registra automaticamente: CustomWorld, hooks do Playwright e todos os steps genéricos.

import './core/world';
import './core/hooks';
import './steps/generic.steps';
