#!/usr/bin/env bash
# abstrator.sh — CLI para gerenciar testes Playwright + Cucumber
set -euo pipefail

# Diretório onde este script está instalado (funciona tanto em dev quanto em node_modules/.bin)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ── cores ────────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'
YELLOW='\033[1;33m'; GRAY='\033[0;90m'; BOLD='\033[1m'; NC='\033[0m'

info()    { echo -e "${CYAN}$*${NC}"; }
ok()      { echo -e "${GREEN}✔  $*${NC}"; }
warn()    { echo -e "${YELLOW}⚠  $*${NC}"; }
err()     { echo -e "${RED}✘  $*${NC}" >&2; }
dim()     { echo -e "${GRAY}$*${NC}"; }
bold()    { echo -e "${BOLD}$*${NC}"; }

# ── utilitários ──────────────────────────────────────────────────────────────
ask() {
  # ask <prompt> <var_name> [default]
  local prompt="$1" var_name="$2" default="${3:-}"
  local hint=""
  [[ -n "$default" ]] && hint=" ${GRAY}(enter = $default)${NC}"
  printf "${BOLD}%s${NC}%b " "$prompt:" "$hint"
  local value
  read -r value
  [[ -z "$value" ]] && value="$default"
  printf -v "$var_name" '%s' "$value"
}

confirm() {
  printf "${YELLOW}%s [s/N]: ${NC}" "$1"
  local resp; read -r resp
  [[ "${resp,,}" == "s" ]]
}

slugify() {
  echo "$1" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9áàãâéêíóôõúüçñ ]/-/g' \
            | sed 's/ /-/g' | sed 's/--*/-/g' | sed 's/^-//;s/-$//'
}

require_file() {
  [[ -f "$1" ]] || { err "$2"; exit 1; }
}

# ── create page ──────────────────────────────────────────────────────────────
cmd_create_page() {
  info "\n📄  Criar mapa de página\n"

  ask "Nome da página (ex: login, dashboard)" page_name
  [[ -z "$page_name" ]] && { err "Nome é obrigatório."; exit 1; }

  ask "URL relativa (ex: /login)" page_url
  [[ -z "$page_url" ]] && { err "URL é obrigatória."; exit 1; }

  mkdir -p pages
  local slug; slug=$(slugify "$page_name")
  local file="pages/${slug}.yml"

  {
    echo "name: \"$page_name\""
    echo "url: \"$page_url\""
    echo "elements:"
  } > "$file"

  echo ""
  info "Adicione os elementos  (deixe o nome em branco para terminar):\n"

  local first_elem="" count=0
  while true; do
    ask "  Nome do elemento (ex: campo usuário)" elem_name
    [[ -z "$elem_name" ]] && break

    ask "  Seletor CSS/XPath (ex: #username)" elem_sel
    [[ -z "$elem_sel" ]] && { warn "  Seletor vazio — elemento ignorado."; continue; }

    printf '  "%s": "%s"\n' "$elem_name" "$elem_sel" >> "$file"
    ok "  Elemento \"$elem_name\" adicionado"
    [[ $count -eq 0 ]] && first_elem="$elem_name"
    (( count++ )) || true

    confirm "  Adicionar mais elementos?" || break
  done

  if [[ $count -eq 0 ]]; then
    warn "Nenhum elemento adicionado. Arquivo criado sem elementos."
  fi

  ok "Salvo em $file"
  echo ""
  dim "Exemplo de uso no Gherkin:"
  dim "  Given estou na página \"$page_name\""
  [[ -n "$first_elem" ]] && dim "  When  clico no elemento \"$first_elem\""
  echo ""
}

# ── create keyword ────────────────────────────────────────────────────────────
cmd_create_keyword() {
  info "\n🔑  Criar keyword reutilizável\n"

  dim "Steps disponíveis (substitua {string} pelo valor entre aspas duplas):"
  dim "  estou na página {string}"
  dim "  navego para a url {string}"
  dim "  clico no elemento {string}"
  dim "  clico duas vezes no elemento {string}"
  dim "  digito {string} no elemento {string}"
  dim "  limpo o elemento {string}"
  dim "  seleciono {string} no elemento {string}"
  dim "  pressiono Enter no elemento {string}"
  dim "  aguardo {string} milissegundos"
  dim "  aguardo o elemento {string} estar visível"
  dim "  executo a keyword {string}"
  dim "  o elemento {string} deve estar visível"
  dim "  o elemento {string} não deve estar visível"
  dim "  o elemento {string} deve conter {string}"
  dim "  o elemento {string} deve ter o valor {string}"
  dim "  a url deve conter {string}"
  dim "  o título da página deve ser {string}"
  echo ""

  ask "Nome da keyword (ex: autenticar como admin)" kw_name
  [[ -z "$kw_name" ]] && { err "Nome é obrigatório."; exit 1; }

  mkdir -p keywords
  local slug; slug=$(slugify "$kw_name")
  local file="keywords/${slug}.yml"

  {
    echo "name: \"$kw_name\""
    echo "steps:"
  } > "$file"

  echo ""
  info "Adicione os steps  (enter em branco para terminar):\n"

  local count=0
  while true; do
    (( count++ )) || true
    ask "  Step $count (ex: estou na página \"login\")" step_text
    [[ -z "$step_text" ]] && { (( count-- )) || true; break; }

    printf '  - "%s"\n' "$step_text" >> "$file"
    ok "  Step adicionado"

    confirm "  Adicionar mais steps?" || break
  done

  if [[ $count -eq 0 ]]; then
    err "Nenhum step adicionado. Keyword não foi salva."
    rm -f "$file"
    exit 1
  fi

  ok "Salvo em $file"
  echo ""
  dim "Exemplo de uso no Gherkin:"
  dim "  When executo a keyword \"$kw_name\""
  echo ""
}

# ── run ───────────────────────────────────────────────────────────────────────
cmd_run() {
  local tags="${1:-}"
  local headed="${2:-}"
  info "\n🚀  Executando testes...\n"

  local args=()
  [[ -n "$tags" ]] && args+=("--tags" "$tags")

  if [[ "$headed" == "true" ]]; then
    info "Modo: browser visível\n"
    args+=("--world-parameters" '{"headless":false}')
  fi

  mkdir -p results

  if npx cucumber-js "${args[@]}"; then
    ok "Todos os testes passaram!"
  else
    err "Testes falharam. Veja o output acima."
    exit 1
  fi
}

# ── report ────────────────────────────────────────────────────────────────────
cmd_report() {
  local format="${1:-json}"
  require_file "results/cucumber-report.json" \
    "Nenhum relatório encontrado. Execute primeiro: ./abstrator.sh run"

  node "$SCRIPT_DIR/src/cli/report.js" "$format"
}

# ── list ──────────────────────────────────────────────────────────────────────
cmd_list() {
  case "${1:-}" in
    pages)
      info "\n📄  Páginas mapeadas:\n"
      if ls pages/*.yml &>/dev/null 2>&1; then
        for f in pages/*.yml; do
          local name; name=$(grep '^name:' "$f" | sed 's/name: *//;s/"//g')
          local url;  url=$(grep '^url:'  "$f" | sed 's/url: *//;s/"//g')
          local count; count=$(grep -c '^\s\+"' "$f" 2>/dev/null || echo 0)
          printf "  ${BOLD}%-20s${NC} ${GRAY}%-20s${NC} %s elementos\n" "$name" "$url" "$count"
        done
      else
        dim "  Nenhuma página criada ainda."
      fi
      echo ""
      ;;
    keywords)
      info "\n🔑  Keywords disponíveis:\n"
      if ls keywords/*.yml &>/dev/null 2>&1; then
        for f in keywords/*.yml; do
          local name; name=$(grep '^name:' "$f" | sed 's/name: *//;s/"//g')
          local count; count=$(grep -c '^\s*-' "$f" 2>/dev/null || echo 0)
          printf "  ${BOLD}%-30s${NC} ${GRAY}%s steps${NC}\n" "$name" "$count"
        done
      else
        dim "  Nenhuma keyword criada ainda."
      fi
      echo ""
      ;;
    *)
      cmd_list pages
      cmd_list keywords
      ;;
  esac
}

# ── help ─────────────────────────────────────────────────────────────────────
show_help() {
  echo ""
  bold "abstrator.sh — Playwright + Cucumber com mapeamento YAML"
  echo ""
  echo "  Comandos:"
  echo ""
  printf "  ${CYAN}%-35s${NC} %s\n" "create page"              "Wizard para criar mapa de página"
  printf "  ${CYAN}%-35s${NC} %s\n" "create keyword"           "Wizard para criar keyword reutilizável"
  printf "  ${CYAN}%-35s${NC} %s\n" "run [--tags @tag] [--headed]" "Executar os testes Cucumber"
  printf "  ${CYAN}%-35s${NC} %s\n" "report [json|yaml]"       "Gerar relatório dos últimos testes"
  printf "  ${CYAN}%-35s${NC} %s\n" "list [pages|keywords]"    "Listar páginas e keywords criadas"
  echo ""
  echo "  Exemplos:"
  dim "    ./abstrator.sh create page"
  dim "    ./abstrator.sh create keyword"
  dim "    ./abstrator.sh run"
  dim "    ./abstrator.sh run --tags @smoke"
  dim "    ./abstrator.sh report"
  dim "    ./abstrator.sh report yaml"
  dim "    ./abstrator.sh list"
  echo ""
}

# ── dispatch ──────────────────────────────────────────────────────────────────
CMD="${1:-help}"
shift || true

case "$CMD" in
  create)
    SUB="${1:-}"
    shift || true
    case "$SUB" in
      page)    cmd_create_page ;;
      keyword) cmd_create_keyword ;;
      *)       err "Uso: ./abstrator.sh create [page|keyword]"; exit 1 ;;
    esac
    ;;
  run)
    TAGS=""
    HEADED=""
    while [[ $# -gt 0 ]]; do
      case "$1" in
        --tags|-t)  shift; TAGS="${1:-}"; shift ;;
        --headed)   HEADED="true"; shift ;;
        *) shift ;;
      esac
    done
    cmd_run "$TAGS" "$HEADED"
    ;;
  report)
    cmd_report "${1:-json}"
    ;;
  list)
    cmd_list "${1:-}"
    ;;
  help|--help|-h)
    show_help
    ;;
  *)
    err "Comando desconhecido: $CMD"
    show_help
    exit 1
    ;;
esac
