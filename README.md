# playwright-abstrator

Abstração de testes E2E com **Playwright + Cucumber** onde páginas e keywords são mapeadas em arquivos YAML externos. O QA escreve Gherkin em português sem tocar em código.

Pode ser usado **standalone** (este repositório) ou como **biblioteca** em qualquer projeto.

---

## Usando como biblioteca (recomendado)

### 1. Instalar no seu projeto

```bash
npm install --save-dev playwright-abstrator playwright @cucumber/cucumber js-yaml ts-node typescript
npx playwright install chromium
```

### 2. Criar o `cucumber.yml` no seu projeto

```yaml
default:
  paths:
    - features/**/*.feature
  requireModule:
    - ts-node/register
  require:
    - node_modules/playwright-abstrator/dist/register.js  # ← toda a mágica aqui
  format:
    - progress-bar
    - "json:results/cucumber-report.json"
  worldParameters:
    baseUrl: "http://localhost:4200"
    headless: true
```

### 3. Criar a estrutura de pastas

```
meu-projeto/
├── pages/        ← seus mapas de página (YAML)
├── keywords/     ← suas keywords (YAML)
├── features/     ← seus arquivos .feature
├── results/      ← relatórios gerados
└── cucumber.yml
```

### 4. Usar o CLI

```bash
# via npx (sem instalar globalmente)
npx abstrator create page
npx abstrator run
npx abstrator report
```

### 5. Estender com steps próprios (opcional)

```typescript
// features/support/meus-steps.ts
import { Given } from '@cucumber/cucumber';
import { pageRegistry, CustomWorld } from 'playwright-abstrator';

Given('faço algo específico', async function (this: CustomWorld) {
  // acesso ao this.page, this.currentPage, this.baseUrl
  const sel = this.currentPage.getSelector('meu elemento');
  await this.page.focus(sel);
});
```

Adicione o arquivo no `cucumber.yml`:
```yaml
require:
  - node_modules/playwright-abstrator/dist/register.js
  - features/support/**/*.ts   # ← seus steps customizados
```

---

---

## Instalação standalone (desenvolvimento da lib)

---

```bash
npm install
npx playwright install chromium
```

---

## CLI — `abstrator.sh`

```bash
./abstrator.sh <comando>
```

| Comando | Descrição |
|---|---|
| `create page` | Wizard para criar mapa de página |
| `create keyword` | Wizard para criar keyword reutilizável |
| `run` | Executar todos os testes |
| `run --tags @tag` | Executar só os cenários com a tag |
| `run --headed` | Executar com browser visível |
| `report` | Gerar relatório JSON dos últimos testes |
| `report yaml` | Gerar relatório YAML dos últimos testes |
| `list` | Listar páginas e keywords criadas |
| `list pages` | Listar só as páginas |
| `list keywords` | Listar só as keywords |

---

## Estrutura de arquivos

```
pages/         → Mapas de página (YAML)
keywords/      → Keywords reutilizáveis (YAML)
features/      → Arquivos Gherkin (.feature)
results/       → Relatórios gerados após o run
src/
  core/        → Engine: world, hooks, registries
  steps/       → Step definitions genéricos
  cli/         → Gerador de relatório
cucumber.yml   → Configuração do Cucumber
abstrator.sh   → CLI principal
```

---

## Mapeamento de páginas

Cada página é um arquivo YAML em `pages/`. Criado via `./abstrator.sh create page` ou manualmente.

```yaml
# pages/login.yml
name: "login"
url: "/login"
elements:
  "campo usuário": "#username"
  "campo senha": "#password"
  "botão entrar": "#btn-login"
  "mensagem de erro": ".error-message"
```

**`name`** — nome usado no Gherkin  
**`url`** — caminho relativo concatenado com o `baseUrl` do `cucumber.yml`  
**`elements`** — nome legível → seletor CSS/XPath

---

## Keywords

Keywords agrupam sequências de steps reutilizáveis. Criadas via `./abstrator.sh create keyword` ou manualmente em `keywords/`.

```yaml
# keywords/autenticar-como-admin.yml
name: "autenticar como admin"
steps:
  - "estou na página \"login\""
  - "digito \"admin\" no elemento \"campo usuário\""
  - "digito \"admin123\" no elemento \"campo senha\""
  - "clico no elemento \"botão entrar\""
```

---

## Escrevendo features

```gherkin
Feature: Autenticação

  Scenario: Login com credenciais válidas
    Given estou na página "login"
    When digito "admin" no elemento "campo usuário"
    And digito "admin123" no elemento "campo senha"
    And clico no elemento "botão entrar"
    Then a url deve conter "dashboard"
    And o texto "Bem-vindo" deve estar visível

  Scenario: Login usando keyword
    When executo a keyword "autenticar como admin"
    Then a url deve conter "dashboard"

  @smoke
  Scenario: Erro com credenciais inválidas
    Given estou na página "login"
    When digito "errado" no elemento "campo usuário"
    And digito "errado" no elemento "campo senha"
    And clico no elemento "botão entrar"
    Then o elemento "mensagem de erro" deve estar visível
    And o elemento "mensagem de erro" deve conter "Credenciais inválidas"
```

---

## Steps disponíveis

### Navegação

| Step | Descrição |
|---|---|
| `estou na página {string}` | Navega para a URL da página mapeada |
| `navego para a url {string}` | Navega para uma URL absoluta |

### Ações

| Step | Descrição |
|---|---|
| `clico no elemento {string}` | Clica no elemento mapeado |
| `clico duas vezes no elemento {string}` | Duplo clique |
| `digito {string} no elemento {string}` | Preenche um campo |
| `limpo o elemento {string}` | Limpa o valor de um campo |
| `seleciono {string} no elemento {string}` | Seleciona opção num `<select>` |
| `pressiono Enter no elemento {string}` | Pressiona Enter num campo |
| `aguardo {string} milissegundos` | Pausa explícita |
| `aguardo o elemento {string} estar visível` | Espera o elemento aparecer |
| `executo a keyword {string}` | Executa uma keyword mapeada |

### Verificações

| Step | Descrição |
|---|---|
| `o elemento {string} deve estar visível` | Verifica visibilidade por elemento mapeado |
| `o elemento {string} não deve estar visível` | Verifica que está oculto |
| `o elemento {string} deve conter {string}` | Verifica texto do elemento |
| `o elemento {string} deve ter o valor {string}` | Verifica valor de input |
| `o elemento {string} deve estar habilitado` | Verifica que está habilitado |
| `o elemento {string} deve estar desabilitado` | Verifica que está desabilitado |
| `a url deve conter {string}` | Aguarda e verifica trecho na URL |
| `o título da página deve ser {string}` | Verifica o título da aba |
| `o texto {string} deve estar visível` | Verifica texto livre na página (sem precisar de elemento mapeado) |

---

## Configuração

### `cucumber.yml`

```yaml
worldParameters:
  baseUrl: "http://localhost:4200"   # URL base da aplicação
  headless: true                     # false para ver o browser
```

### Sobrescrever na linha de comando

```bash
# Ver o browser sem alterar o arquivo
./abstrator.sh run --headed

# Filtrar por tag
./abstrator.sh run --tags @smoke
```

---

## Relatório

Após `./abstrator.sh run`, gere o relatório:

```bash
./abstrator.sh report        # → results/relatorio-<timestamp>.json
./abstrator.sh report yaml   # → results/relatorio-<timestamp>.yaml
```

O relatório consolida por feature → cenário → step, com status (`passou`, `falhou`, `pulou`) e duração em ms.
