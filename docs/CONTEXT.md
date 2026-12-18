# Linguagem do domínio (DDD)

Os mesmos nomes valem na conversa, no código e nos testes.

## Contextos delimitados

| Contexto | Responsabilidade | Onde |
|---|---|---|
| **Perfil** | quem é o Pedro: nome, contato, cidade, stack, redes | `src/content/profile.json`, `domain/phone.js` |
| **Feed** | posts, abas e quais posts aparecem em cada aba | `domain/tabs.js`, `adapters/feed-*.js` |
| **Idioma** | idioma atual, dicionários, tradução da página | `domain/language.js`, `application/localizer.js` |
| **Mídia** | trilha sonora (Spotify) e apresentação em voz alta | `application/music-session.js`, `application/narration.js` |
| **Primeira visita** | tutorial de três passos | `domain/tour.js`, `adapters/tour-view.js` |
| **Preferências** | o que o navegador lembra: idioma, tema, tutorial visto | `adapters/preference-store.js` |
| **Diagnóstico** | erros e violações de segurança relatados | `adapters/telemetry.js`, `functions/api/report.js` |

## Glossário

| Termo | Significado | No código |
|---|---|---|
| **Perfil** | a página inteira, no formato de perfil de rede social | `profile` |
| **Post** | um bloco do feed (contato, GitHub, projeto, stack, redes, playlist) | `feed[]`, `post.kind` |
| **Post fixado** | o post de contato, sempre o primeiro | `pinned: true` |
| **Aba** | Posts, Projetos, Redes, Playlist; filtra o feed | `tab`, `post.tabs` |
| **Projeto** | trabalho mostrado no feed, com link para o site ou a demo | `projects[]` |
| **Demo** | versão pública de um projeto, só com dados fictícios (ex.: credenciamento.pedroremigio.com.br) | `project.url` |
| **Trilha sonora** | a playlist do Spotify tocada pelo botão de fone | `MusicSession` |
| **Botão de fone** | botão do topo que toca e pausa a trilha | `#mus`, `Indicator` |
| **Apresentação** | texto lido em voz alta: nome, cargo, bio, cidade, convite | `introductionText` |
| **Tutorial** | dicas da primeira visita (idioma, tema, música) | `TourProgress` |
| **Cortina** | tela de entrada com o nome, antes do perfil | `#curtain`, flag `curtain` |
| **Dicionário** | textos de um idioma (`pt.json`…) | `dictionary` |
| **Chave de texto** | nome de um texto nos dicionários (`p1T`, `musicTap`) | `data-i18n`, `localizer.text()` |
| **Relatório** | erro de JS ou violação de CSP enviado ao servidor | `report`, `/api/report` |
| **Flag** | liga/desliga de uma função, decidido no build | `config/flags.json`, `FLAGS` |

## Invariantes do domínio

- Telefone sempre em E.164 (`+5582…`); o objeto `PhoneNumber` recusa outro formato.
- Os três dicionários têm exatamente as mesmas chaves, todas preenchidas.
- Todo link externo é `https://` e abre em nova aba com `rel="noopener"`.
- O botão de fone só fica aceso quando o player confirma que está tocando.
- O post da playlist nunca é redesenhado (o player não pode reiniciar ao trocar o idioma).
