import { Given } from '@cucumber/cucumber';
import assert from 'assert';
import { pageRegistry } from '../core/page-registry';
import { keywordRunner } from '../core/keyword-runner';
import { stepRegistry } from '../core/step-registry';
import type { CustomWorld } from '../core/world';

function step(
  template: string,
  handler: (this: CustomWorld, ...args: string[]) => Promise<void>
) {
  Given(template, handler);
  stepRegistry.register(template, handler);
}

// ---------------------------------------------------------------------------
// Navegação
// ---------------------------------------------------------------------------

step('estou na página {string}', async function (pageName) {
  const pageMap = pageRegistry.get(pageName);
  await this.page.goto(this.baseUrl + pageMap.url);
  this.currentPage = pageMap;
});

step('navego para a url {string}', async function (url) {
  await this.page.goto(url);
});

// ---------------------------------------------------------------------------
// Ações
// ---------------------------------------------------------------------------

step('clico no elemento {string}', async function (elementName) {
  const loc = this.page.locator(this.currentPage.getSelector(elementName));
  await loc.waitFor({ state: 'visible' });
  await loc.scrollIntoViewIfNeeded();
  await loc.click();
});

step('clico duas vezes no elemento {string}', async function (elementName) {
  const loc = this.page.locator(this.currentPage.getSelector(elementName));
  await loc.waitFor({ state: 'visible' });
  await loc.scrollIntoViewIfNeeded();
  await loc.dblclick();
});

step('digito {string} no elemento {string}', async function (text, elementName) {
  await this.page.fill(this.currentPage.getSelector(elementName), text);
});

step('limpo o elemento {string}', async function (elementName) {
  await this.page.fill(this.currentPage.getSelector(elementName), '');
});

step('seleciono {string} no elemento {string}', async function (value, elementName) {
  await this.page.selectOption(this.currentPage.getSelector(elementName), value);
});

step('pressiono Enter no elemento {string}', async function (elementName) {
  await this.page.press(this.currentPage.getSelector(elementName), 'Enter');
});

step('aguardo {string} milissegundos', async function (ms) {
  await this.page.waitForTimeout(parseInt(ms, 10));
});

step('aguardo o elemento {string} estar visível', async function (elementName) {
  await this.page.locator(this.currentPage.getSelector(elementName)).waitFor({ state: 'visible' });
});

// ---------------------------------------------------------------------------
// Keywords
// ---------------------------------------------------------------------------

step('executo a keyword {string}', async function (keywordName) {
  await keywordRunner.run(keywordName, this);
});

// ---------------------------------------------------------------------------
// Verificações
// ---------------------------------------------------------------------------

step('o elemento {string} deve estar visível', async function (elementName) {
  const loc = this.page.locator(this.currentPage.getSelector(elementName));
  await loc.waitFor({ state: 'visible' });
});

step('o elemento {string} não deve estar visível', async function (elementName) {
  const loc = this.page.locator(this.currentPage.getSelector(elementName));
  await loc.waitFor({ state: 'hidden' });
});

step('o elemento {string} deve conter {string}', async function (elementName, text) {
  const sel     = this.currentPage.getSelector(elementName);
  const content = await this.page.locator(sel).textContent() ?? '';
  assert(
    content.includes(text),
    `Elemento "${elementName}" deveria conter "${text}" mas tem: "${content}"`
  );
});

step('o elemento {string} deve ter o valor {string}', async function (elementName, value) {
  const sel   = this.currentPage.getSelector(elementName);
  const atual = await this.page.locator(sel).inputValue();
  assert.strictEqual(atual, value, `Elemento "${elementName}": valor esperado "${value}", atual "${atual}"`);
});

step('o elemento {string} deve estar habilitado', async function (elementName) {
  const sel     = this.currentPage.getSelector(elementName);
  const enabled = await this.page.locator(sel).isEnabled();
  assert(enabled, `Elemento "${elementName}" deveria estar habilitado`);
});

step('o elemento {string} deve estar desabilitado', async function (elementName) {
  const sel     = this.currentPage.getSelector(elementName);
  const enabled = await this.page.locator(sel).isEnabled();
  assert(!enabled, `Elemento "${elementName}" deveria estar desabilitado`);
});

step('a url deve conter {string}', async function (urlPart) {
  await this.page.waitForURL((url) => url.href.includes(urlPart), { waitUntil: 'networkidle' });
});

step('o título da página deve ser {string}', async function (title) {
  const atual = await this.page.title();
  assert.strictEqual(atual, title, `Título esperado "${title}", atual "${atual}"`);
});

step('o texto {string} deve estar visível', async function (text) {
  await this.page.locator(`text=${text}`).first().waitFor({ state: 'visible' });
});
