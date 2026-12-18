# Arquitetura

## Visão geral (C4, nível de contexto)

```
 Visitante (celular via NFC/QR, ou computador)
        │ HTTPS
        ▼
 Cloudflare (DNS, TLS, cache, cabeçalhos de segurança)
        │
        ├── Cloudflare Pages ── dist/ (index.html único + imagens + fonte)
        └── Pages Function ──── POST /api/report  → logs do Cloudflare
        │
        ├── open.spotify.com    player da playlist (iframe, carregado só quando precisa)
        └── wa.me / mailto      contato (links, nada é enviado pelo site)
```

Não há banco de dados, login nem formulário. O único código de servidor é a `/api/report`,
que só escreve uma linha de log por erro recebido.

## Camadas (Clean Architecture / Hexagonal)

As dependências só apontam para dentro. O domínio não conhece o navegador; os adaptadores conhecem tudo.

```
             ┌──────────────────────────────────────────┐
             │ adapters/  (DOM, Spotify, voz, storage)  │
             │   ┌──────────────────────────────────┐   │
             │   │ application/  (casos de uso)     │   │
             │   │   ┌──────────────────────────┐   │   │
             │   │   │ domain/  (regras puras)  │   │   │
             │   │   └──────────────────────────┘   │   │
             │   └──────────────────────────────────┘   │
             └──────────────────────────────────────────┘
                main.js  (raiz de composição: liga tudo)
```

| Camada | O que tem | Pode usar | Testado com |
|---|---|---|---|
| `domain/` | `PhoneNumber`, idioma, regras das abas, `TourProgress`, `escapeHtml` | nada | testes unitários puros |
| `application/` | `MusicSession`, `Localizer`, texto da apresentação | `domain/` e **portas** | unitários com dublês das portas |
| `adapters/` | telas, templates, Spotify, voz, `localStorage`, telemetria | tudo acima + navegador | e2e no Chromium |
| `main.js` | cria e conecta as peças, lê `CONTENT` e `FLAGS` | tudo | e2e |

### Portas e adaptadores

| Porta (interface) | Quem usa | Adaptador de produção | Dublê nos testes |
|---|---|---|---|
| `MusicPlayer` — `load({onReady,onState,onFail})`, `play`, `resume`, `pause` | `MusicSession` | `SpotifyPlayer` | `fakePlayer()` |
| `Indicator` — `show(tocando)` | `MusicSession` | `createMusicIndicator` (botão de fone) | `fakeIndicator()` |
| `Notifier` — `notify(chave, destaque, ms)` | `MusicSession` | `createToast` | `fakeNotifier()` |
| `Timer` — igual a `setTimeout` | `MusicSession` | `setTimeout` | `manualTimer()` |
| `Narrator` — `isSupported`, `speak`, `stop`, `isSpeaking` | `NarrationView` | `createSpeechNarrator` (Web Speech API) | — |
| `PreferenceStore` — `read`, `write` | idioma, tema, tutorial | `createPreferenceStore(localStorage)` | — |

Trocar o Spotify pelo YouTube, por exemplo, é escrever um `YouTubePlayer` com os mesmos quatro métodos
e trocar uma linha em `main.js`. A `MusicSession` e os testes dela não mudam.

### SOLID e Object Calisthenics, na prática

- **S** — cada módulo tem um motivo para mudar (`tabs-view.js` só abas, `toast-view.js` só aviso).
- **O** — tipo de post novo = uma entrada em `POST_BODIES` + uma no `profile.json`; nada mais muda.
- **L** — qualquer `MusicPlayer` serve para a `MusicSession` (o dublê dos testes prova isso).
- **I** — as portas são pequenas: o indicador só tem `show`.
- **D** — a `MusicSession` recebe player, indicador, aviso e relógio por injeção; não cria nenhum.
- **Calisthenics** — retornos antecipados em vez de `else`; objeto de valor no lugar de string solta
  (`PhoneNumber`); nomes inteiros (`#wantsToPlay`, não `wp`); classes e funções pequenas; estado
  privado (`#campo`) sem getters/setters genéricos.

## Build (de `src/` para `dist/`)

`build.py` (só biblioteca padrão do Python):

1. Lê `src/index.html` e aplica as flags de marcação (`<!-- flag:x -->…<!-- /flag:x -->`).
2. Junta `src/styles/*.css` em ordem de nome e os ícones (`src/icons.svg` + `src/qr.svg`).
3. Junta os módulos ES em ordem de dependência (a partir de `main.js`), tira `import`/`export`,
   comentários de linha inteira e indentação, e injeta `CONTENT` e `FLAGS` em JSON.
4. Confere a sintaxe com `node --check` e que nenhum marcador ficou sem preencher.
5. Gera `_headers` com a CSP contendo o hash SHA-256 de cada `<script>` embutido.

O resultado é **uma** requisição HTML com tudo dentro: é o que garante a nota 100 de desempenho.

## Decisões registradas (ADRs)

### ADR-001 · Página única com tudo embutido
**Contexto:** o site abre por NFC/QR, quase sempre no 4G. **Decisão:** CSS, JS, ícones e conteúdo
embutidos num só HTML; só imagens e fonte à parte, com cache de 1 ano. **Consequência:** primeira
pintura rápida e 100 no PageSpeed; o código-fonte fica separado em `src/` e o build junta.

### ADR-002 · Sem framework e sem dependências de produção
**Contexto:** um perfil com 7 posts. **Decisão:** JavaScript puro em módulos ES; build em Python
sem pacotes; testes com `node:test` e `unittest`. **Consequência:** nada para atualizar por
segurança em produção (A03), build reprodutível. Playwright e Lighthouse só existem no CI.

### ADR-003 · Arquitetura hexagonal num site estático
**Contexto:** a lógica que mais quebrou (música) depende de serviço externo. **Decisão:** regras em
`application/` falando com portas; Spotify, DOM e voz como adaptadores. **Consequência:** a lógica da
música é testada sem navegador e sem Spotify; dá para trocar o provedor sem tocar nas regras.

### ADR-004 · Player do Spotify carregado sob demanda e forçado a "eager"
**Contexto:** o Spotify cria o iframe com `loading="lazy"`, e o play ficava parado até a pessoa
rolar até o player. **Decisão:** carregar a API só perto da tela ou no toque do fone, e trocar o
iframe para `eager` assim que ele é criado. **Consequência:** a música começa em ~1 s sem rolar.

### ADR-005 · CSP com hash + `'unsafe-eval'` só por causa do Spotify
**Contexto:** a iFrame API do Spotify usa `eval`. **Decisão:** liberar `'unsafe-eval'`, mantendo os
scripts próprios presos por hash e os domínios do Spotify listados. Nenhum dado de visitante chega a
`eval` no nosso código. O build falha se alguém tirar essas regras sem trocar o player.
**Revisar** se trocar de provedor de música.

### ADR-006 · Feature flags no build
**Contexto:** trunk-based development, sem branches longas. **Decisão:** `config/flags.json` lido no
build: flags de marcação somem do HTML; flags de comportamento chegam como `FLAGS`. **Consequência:**
código novo pode entrar na `main` desligado, sem custo para o visitante.

### ADR-007 · Observabilidade sem rastrear visitantes
**Contexto:** Pedro não quer estatística de visitas, mas erros precisam aparecer. **Decisão:** só
erros de JS e violações de CSP vão para `/api/report`, no máximo 5 por visita, sem IP, cookie ou
identificador. Logs e marcações de desempenho locais só com `?debug`. **Consequência:** dá para saber
quando algo quebra em produção sem coletar dado pessoal.

### ADR-008 · Peso do script
**Contexto:** nomes descritivos e camadas aumentaram o JS em ~3 KB comprimido. **Decisão:** aceitar,
com orçamento de 32 KB para o HTML comprimido (teste de integração e evals). **Revisar** se passar
do orçamento: aí vale um minificador no build.
