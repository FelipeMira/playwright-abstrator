import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { PageMap, PageMapData } from './page-map';

class PageRegistry {
  private pages = new Map<string, PageMap>();
  private pagesDir: string;

  constructor(pagesDir = path.join(process.cwd(), 'pages')) {
    this.pagesDir = pagesDir;
    this.load();
  }

  private load() {
    if (!fs.existsSync(this.pagesDir)) return;

    const files = fs.readdirSync(this.pagesDir).filter(
      (f) => f.endsWith('.yml') || f.endsWith('.yaml')
    );

    for (const file of files) {
      const content = fs.readFileSync(path.join(this.pagesDir, file), 'utf8');
      const data = yaml.load(content) as PageMapData;
      this.pages.set(data.name.toLowerCase(), new PageMap(data));
    }
  }

  get(name: string): PageMap {
    const pageMap = this.pages.get(name.toLowerCase());
    if (!pageMap) {
      const available = [...this.pages.keys()].join(', ');
      throw new Error(
        `Página "${name}" não encontrada.\nPáginas disponíveis: ${available}`
      );
    }
    return pageMap;
  }

  reload() {
    this.pages.clear();
    this.load();
  }

  list(): string[] {
    return [...this.pages.keys()];
  }
}

export const pageRegistry = new PageRegistry();
