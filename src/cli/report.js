#!/usr/bin/env node
// Lê results/cucumber-report.json e salva um relatório formatado em results/
'use strict';

const fs   = require('fs');
const path = require('path');

const format   = process.argv[2] ?? 'json';
const reportIn = path.join(process.cwd(), 'results', 'cucumber-report.json');
const raw      = JSON.parse(fs.readFileSync(reportIn, 'utf8'));

let total = 0, passou = 0, falhou = 0, pulou = 0;

const features = raw.map(feature => {
  const cenarios = feature.elements.map(scenario => {
    const steps = scenario.steps.map(step => ({
      step:       `${step.keyword.trim()} ${step.name}`.trim(),
      status:     step.result.status,
      duracao_ms: step.result.duration ? Math.round(step.result.duration / 1e6) : 0,
      ...(step.result.error_message ? { erro: step.result.error_message } : {}),
    }));

    const status =
      steps.some(s => s.status === 'failed')  ? 'falhou' :
      steps.some(s => s.status === 'skipped') ? 'pulou'  : 'passou';

    total++;
    if (status === 'passou') passou++;
    else if (status === 'falhou') falhou++;
    else pulou++;

    return { nome: scenario.name, status, steps };
  });

  return { feature: feature.name, cenarios };
});

const summary = {
  gerado_em: new Date().toISOString(),
  resumo:    { total, passou, falhou, pulou },
  features,
};

const timestamp  = new Date().toISOString().replace(/[:.]/g, '-');
const resultsDir = path.join(process.cwd(), 'results');
fs.mkdirSync(resultsDir, { recursive: true });

const outFile = path.join(resultsDir, `relatorio-${timestamp}.${format}`);

if (format === 'yaml') {
  const yaml = require('js-yaml');
  fs.writeFileSync(outFile, yaml.dump(summary, { quotingType: '"' }), 'utf8');
} else {
  fs.writeFileSync(outFile, JSON.stringify(summary, null, 2), 'utf8');
}

// Resumo no terminal
const G = '\x1b[32m', R = '\x1b[31m', Y = '\x1b[33m', C = '\x1b[36m', NC = '\x1b[0m';
console.log(`\n${C}Relatório salvo: results/relatorio-${timestamp}.${format}${NC}\n`);
console.log(`  Total    : ${total}`);
console.log(`${G}  Passou   : ${passou}${NC}`);
console.log(`${R}  Falhou   : ${falhou}${NC}`);
console.log(`${Y}  Pulou    : ${pulou}${NC}\n`);
