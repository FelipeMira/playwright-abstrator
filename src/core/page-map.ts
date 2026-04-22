export interface PageMapData {
  name: string;
  url: string;
  elements: Record<string, string>;
}

export class PageMap {
  readonly name: string;
  readonly url: string;
  private elements: Record<string, string>;

  constructor(data: PageMapData) {
    this.name = data.name;
    this.url = data.url;
    this.elements = data.elements ?? {};
  }

  getSelector(elementName: string): string {
    const selector = this.elements[elementName];
    if (!selector) {
      const available = Object.keys(this.elements).join(', ');
      throw new Error(
        `Elemento "${elementName}" não encontrado na página "${this.name}".\nElementos disponíveis: ${available}`
      );
    }
    return selector;
  }

  getElements(): Record<string, string> {
    return { ...this.elements };
  }
}
