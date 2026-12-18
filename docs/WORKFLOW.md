# Fluxo de trabalho

## Trunk-based development

- Existe uma branch só que importa: `main`. Cada commit nela vai para o ar.
- Mudança pequena vai direto na `main`. Mudança maior: branch curta (horas, não semanas) e pull
  request; o Cloudflare gera um site de prévia para cada branch, e o CI roda nos dois casos.
- Função pela metade entra **desligada** por flag (abaixo), em vez de ficar parada numa branch.

## Feature flags

`config/flags.json`. Cada flag tem `enabled` e uma descrição.

| Flag | O que liga |
|---|---|
| `curtain` | tela de entrada com o nome |
| `tour` | tutorial da primeira visita |
| `narration` | botão "Ouvir apresentação" |
| `music` | botão de fone e carregamento do Spotify |
| `telemetry` | envio de erros para `/api/report` |
| `debugLog` | logs no console (também liga com `?debug` na URL) |

As flags são resolvidas no build: com a flag desligada, a marcação dela some do HTML e o código não
roda. Desligar = mudar para `false` e fazer commit. Se `music` for desligada, tire também o passo 3
do tutorial (`TOUR_STEPS` em `src/adapters/tour-view.js`).

## Pirâmide de testes e TDD

```
            ╱╲        e2e (11)          Chromium real, cabeçalhos reais, layout de 320 px a desktop
           ╱  ╲                         com letra normal e no dobro          → tests/e2e
          ╱────╲      integração (13)   o build de verdade: CSP, orçamento, referências → tests/integration
         ╱      ╲
        ╱────────╲    unitários (34)    domínio, casos de uso, templates, contrato, API → tests/unit
```

Regra: comportamento novo começa por um teste que falha. Exemplo real deste repositório: os testes
`se o player falha depois do toque, o aviso vem na hora…` foram escritos, vistos falhando, e só então
a `MusicSession` mudou.

## CI/CD

```
 commit na main ──► Cloudflare Pages: npm run build ──► testes ok? ──► publica
                                                   └──► falhou?  ──► site fica na versão anterior
              └──► GitHub Actions: unitários + integração + build
                                   e2e no Chromium + evals (Lighthouse, orçamentos)
                                   CodeQL (JS e Python) · gitleaks
```

Configuração do Cloudflare Pages: comando de build `npm run build`, pasta de saída `dist`,
variável `NODE_VERSION` vinda do `.nvmrc`.

## Eval-driven development

`evals/quality.json` define, em números, o que é "bom": nota mínima do Lighthouse por categoria, zero
auditorias reprovadas, orçamento de LCP, CLS, TBT e de peso do HTML, e zero problemas de layout.
Toda mudança, de pessoa ou de IA, precisa manter os evals verdes (`npm run evals`). Para mudar um
critério, mude o `quality.json` no mesmo commit e explique o motivo.

## Observabilidade

| Sinal | Como ver |
|---|---|
| **Logs** estruturados (JSON) do navegador | abra o site com `?debug` e veja o console |
| **Métricas** (contadores de idioma, relatórios) | `?debug` → `window.__metrics` no console |
| **Rastros** (`app:boot`, `music:api-ready`) | DevTools → Performance → Timings |
| **Erros em produção** | Cloudflare → Workers & Pages → `pedroremigio-com-br` → Logs (linhas `client-report`) |

## Trabalhando com IA (engenharia de contexto)

- `CLAUDE.md` na raiz tem as regras do projeto que um assistente precisa saber antes de mexer.
- `.claude/agents/` define três agentes revisores (acessibilidade, segurança e desempenho), cada um
  com contexto e critérios próprios. Num pedido grande, o assistente principal implementa e chama os
  três para revisar em paralelo antes de concluir.
- Os evals são o critério de pronto: a IA não declara uma tarefa concluída com evals vermelhos.
