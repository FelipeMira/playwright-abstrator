import { setWorldConstructor, World, IWorldOptions } from '@cucumber/cucumber';
import type { Browser, BrowserContext, Page } from 'playwright';
import type { PageMap } from './page-map';

export interface WorldParameters {
  baseUrl?: string;
  headless?: boolean;
}

export class CustomWorld extends World {
  browser!: Browser;
  context!: BrowserContext;
  page!: Page;
  currentPage!: PageMap;
  baseUrl: string;
  headless: boolean;

  constructor(options: IWorldOptions) {
    super(options);
    const params = options.parameters as WorldParameters;
    this.baseUrl  = params.baseUrl  ?? '';
    this.headless = params.headless ?? true;
  }
}

setWorldConstructor(CustomWorld);
