# pedroremigio.com.br

Cartão de visitas digital e portfólio de Pedro Remigio, aberto pelo chaveiro NFC e pelo QR code.
Uma página só, estilo perfil do Twitter antigo, em português, espanhol e inglês, com tema escuro e claro.

**No ar:** https://pedroremigio.com.br · **Meta de qualidade:** PageSpeed 100/100/100/100 no celular e no computador.

## Como o projeto está organizado

```
src/
  content/        ← o que você edita no dia a dia: textos, links, projetos, redes
    profile.json    dados do perfil (validado por contracts/content.schema.json)
    pt.json es.json en.json   textos nos três idiomas (mesmas chaves nos três)
  domain/         regras puras, sem navegador (telefone, idioma, abas, tutorial)
  application/    casos de uso (tocar música, apresentação em voz alta, idioma)
  adapters/       tudo que fala com o navegador: telas, Spotify, voz, armazenamento, telemetria
  styles/         CSS em partes, juntado em ordem de nome
  index.html      esqueleto da página
  main.js         raiz de composição: liga as peças
public/           arquivos servidos como estão (fonte, fotos, robots, sitemap, llms.txt)
config/           feature flags e cabeçalhos HTTP (segurança e cache)
contracts/        contratos: JSON Schema do conteúdo e OpenAPI da /api/report
functions/        única parte com servidor: /api/report (erros e violações de CSP)
tests/            unit (Node) → integration (build) → e2e (navegador)
evals/            critérios de qualidade com números (Lighthouse, peso, layout)
docs/             arquitetura, decisões (ADRs), linguagem do domínio, segurança, fluxo de trabalho
build.py          junta tudo em dist/index.html (sem dependências)
```

A arquitetura completa está em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tarefas comuns

| Quero… | Onde mexer |
|---|---|
| Trocar um texto | `src/content/pt.json`, `es.json` e `en.json` (a mesma chave nos três) |
| Trocar telefone, e-mail, redes, stack | `src/content/profile.json` |
| Adicionar um projeto | `projects` e um item `"kind": "project"` em `feed`, no `profile.json`, e os textos nos três idiomas |
| Desligar a tela de entrada, o tutorial, a música… | `config/flags.json` (`"enabled": false`) |
| Mudar cor ou espaçamento | `src/styles/` (cores em `01-base.css`, nas variáveis `--red`, `--bg`…) |

Depois de editar, rode `npm run build`. Se um teste reclamar, a mensagem diz o que faltou.

## Rodar no computador

Precisa de Node 22 e Python 3.

```bash
npm run build          # testes rápidos + gera dist/
npm run serve          # abre dist/ em http://localhost:8080 com os cabeçalhos reais
npm run test:e2e       # testes no navegador (pip install playwright && playwright install chromium)
npm run evals          # Lighthouse + orçamentos de qualidade
npm run check          # tudo acima
```

Ou com Docker, sem instalar nada: `docker compose up site` (site) e `docker compose run --rm check` (tudo).

## Publicação

Todo commit na `main` publica sozinho. O Cloudflare Pages roda `npm run build`, e se um teste falhar
**não publica**: o site continua na versão anterior. O GitHub Actions roda ainda os testes no navegador,
os evals, o CodeQL e a busca de segredos. Detalhes em [docs/WORKFLOW.md](docs/WORKFLOW.md).

## Documentos

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): camadas, portas e adaptadores, decisões registradas (ADRs)
- [docs/CONTEXT.md](docs/CONTEXT.md): linguagem do domínio (DDD)
- [docs/SECURITY.md](docs/SECURITY.md): ameaças e OWASP Top 10:2025 item por item
- [docs/WORKFLOW.md](docs/WORKFLOW.md): trunk-based, feature flags, TDD, CI/CD, evals, observabilidade
- [CLAUDE.md](CLAUDE.md): regras para assistentes de IA que trabalham neste repositório
