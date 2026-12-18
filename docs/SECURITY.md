# Segurança

## Modelo de ameaças

**O que existe para proteger:** a reputação do Pedro (o domínio leva o nome dele), os visitantes
(ninguém pode usar o site para atacar quem o abre) e a conta do Cloudflare/GitHub que publica o site.

**Quem pode atacar:** qualquer pessoa na internet. Não há login, então não há usuário com mais poder.

**Por onde:** a página (injeção de script, clickjacking), scripts de terceiros (Spotify), a cadeia de
publicação (GitHub Actions, dependências), o endpoint `/api/report` e a configuração do Cloudflare.

**Fora do escopo:** o subdomínio `apieventos` e o `eventos` (outros sistemas, outros repositórios).

| Queremos achar | Não precisa reportar |
|---|---|
| Qualquer jeito de rodar script na página | Telefone e e-mail visíveis (são públicos de propósito) |
| Página embutida em outro site | `Access-Control-Allow-Origin: *` em arquivos públicos |
| Abuso de `/api/report` que afete o site | `'unsafe-eval'` na CSP enquanto o Spotify exigir (ADR-005) |
| Segredo commitado no repositório | |

## OWASP Top 10:2025, item por item

| Risco | Situação neste site | Controles | Verificado por |
|---|---|---|---|
| **A01 Quebra de controle de acesso** (inclui SSRF) | Não há área restrita nem servidor que busque URLs | A `/api/report` não lê nem busca nada externo; só aceita POST | `report-function.test.mjs` |
| **A02 Configuração incorreta** | Cabeçalhos são a defesa principal de um site estático | CSP com hash, HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, COOP, `Permissions-Policy`, `nosniff`, `Referrer-Policy`; HTTPS sempre | `test_security_headers_present`, e2e com cabeçalhos reais |
| **A03 Falhas na cadeia de suprimentos** | Nenhuma dependência de produção | Actions fixadas por hash de commit + Dependabot; build só com biblioteca padrão; Playwright e Lighthouse com versão fixa e só no CI | `.github/dependabot.yml`, revisão de PR |
| **A04 Falhas criptográficas** | Sem dados sensíveis guardados | TLS do Cloudflare, HSTS de 1 ano, `upgrade-insecure-requests`; nenhum segredo no código | gitleaks no CI |
| **A05 Injeção** | O feed é montado com HTML a partir de dados | Todo texto passa por `escapeHtml`; nenhum `eval` ou `onclick` no nosso código; CSP bloqueia script de fora da lista; o idioma da URL ou do armazenamento passa por lista branca | `feed-templates.test.mjs` (teste de injeção), `test_no_inline_event_handlers`, CodeQL |
| **A06 Design inseguro** | — | Modelo de ameaças acima; dados de terceiros (Spotify) isolados em iframe; o credenciamento aparece só como demo com nomes e CPFs fictícios, nunca com dados reais | revisão de arquitetura |
| **A07 Falhas de autenticação** | Não há autenticação | — | — |
| **A08 Integridade de software e dados** | Scripts embutidos podem ser alterados no caminho | Hash SHA-256 de cada script na CSP, recalculado a cada build; o conteúdo passa pelo contrato JSON Schema antes de publicar | `test_every_inline_script_hash_is_in_csp`, `content-contract.test.mjs` |
| **A09 Falhas de log e alerta** | Sem servidor, erros sumiriam | Erros de JS e violações de CSP vão para `/api/report` → logs do Cloudflare (Workers Logs) | `test_javascript_errors_are_reported` |
| **A10 Tratamento incorreto de condições excepcionais** | Spotify fora do ar, sem armazenamento, sem leitor de voz | Toda chamada externa tem plano B: player simples se a API falhar, aviso na hora se a música não toca, `localStorage` com `try/catch`, botão de voz só aparece se existir; a `/api/report` limita tamanho, tipo e campos e nunca quebra com JSON inválido | `music-session.test.mjs`, `test_music_without_spotify_warns_instead_of_pretending`, `report-function.test.mjs` |

## Shift-left: onde cada verificação roda

| Momento | Verificação |
|---|---|
| Ao editar | testes unitários (`npm run test:unit`) em segundos |
| Antes de publicar (Cloudflare) | unitários + integração + checagem de CSP; se falhar, **não publica** |
| Em todo push e PR (GitHub) | e2e no Chromium com os cabeçalhos reais, evals, **CodeQL** (SAST), **gitleaks** (segredos) |
| Toda segunda-feira | CodeQL de novo, com as regras mais novas |
| Toda semana | Dependabot propõe atualização das Actions |

## Como reportar um problema

Mande mensagem para o Pedro pelo WhatsApp do site ou por remigio.pedro@gmail.com. Não abra issue pública
com detalhes de uma falha que ainda não foi corrigida.
