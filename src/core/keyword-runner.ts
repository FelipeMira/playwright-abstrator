import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { stepRegistry } from './step-registry';
import type { CustomWorld } from './world';

interface KeywordData {
  name: string;
  steps: string[];
}

class KeywordRunner {
  private keywords = new Map<string, KeywordData>();
  private keywordsDir: string;

  constructor(keywordsDir = path.join(process.cwd(), 'keywords')) {
    this.keywordsDir = keywordsDir;
    this.load();
  }

  private load() {
    if (!fs.existsSync(this.keywordsDir)) return;

    const files = fs.readdirSync(this.keywordsDir).filter(
      (f) => f.endsWith('.yml') || f.endsWith('.yaml')
    );

    for (const file of files) {
      const content = fs.readFileSync(path.join(this.keywordsDir, file), 'utf8');
      const data = yaml.load(content) as KeywordData;
      this.keywords.set(data.name.toLowerCase(), data);
    }
  }

  async run(keywordName: string, world: CustomWorld) {
    const keyword = this.keywords.get(keywordName.toLowerCase());
    if (!keyword) {
      const available = [...this.keywords.keys()].join(', ');
      throw new Error(
        `Keyword "${keywordName}" não encontrada.\nKeywords disponíveis: ${available}`
      );
    }

    for (const stepText of keyword.steps) {
      await stepRegistry.execute(world, stepText);
    }
  }

  reload() {
    this.keywords.clear();
    this.load();
  }

  list(): string[] {
    return [...this.keywords.keys()];
  }
}

export const keywordRunner = new KeywordRunner();
