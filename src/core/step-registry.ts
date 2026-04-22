import type { CustomWorld } from './world';

type StepHandler = (this: CustomWorld, ...args: string[]) => Promise<void>;

interface StepDefinition {
  pattern: RegExp;
  template: string;
  handler: StepHandler;
}

class StepRegistry {
  private definitions: StepDefinition[] = [];

  register(template: string, handler: StepHandler) {
    this.definitions.push({
      pattern: this.toRegex(template),
      template,
      handler,
    });
  }

  async execute(world: CustomWorld, stepText: string) {
    for (const def of this.definitions) {
      const match = stepText.match(def.pattern);
      if (match) {
        await def.handler.call(world, ...match.slice(1));
        return;
      }
    }
    const available = this.definitions.map((d) => `  - ${d.template}`).join('\n');
    throw new Error(`Step não encontrado: "${stepText}"\n\nSteps disponíveis:\n${available}`);
  }

  list(): string[] {
    return this.definitions.map((d) => d.template);
  }

  // Converts a Cucumber expression like 'digito {string} no elemento {string}'
  // into a RegExp that captures each {string} argument.
  private toRegex(template: string): RegExp {
    const parts = template.split('{string}');
    const escaped = parts
      .map((p) => p.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'))
      .join('"([^"]*)"');
    return new RegExp(`^${escaped}$`, 'i');
  }
}

export const stepRegistry = new StepRegistry();
