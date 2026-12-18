# CLAUDE.md — regras para assistentes de IA neste repositório

Site pessoal do Pedro Remigio (pedroremigio.com.br): uma página, cartão de visitas aberto por NFC/QR.
Responda ao Pedro em **português do Brasil**, em linguagem simples.

## Antes de mudar qualquer coisa

1. Leia `docs/ARCHITECTURE.md` (camadas e ADRs) e `docs/CONTEXT.md` (nomes do domínio).
2. Textos e dados ficam em `src/content/`. Não escreva texto visível dentro do JavaScript.
3. Rode `npm run build` antes e depois. Para mudança visual ou de comportamento, rode também
   `npm run test:e2e` e `npm run evals`.

## Regras que não podem quebrar

- **PageSpeed 100/100/100/100** no celular e no computador, sem nenhuma sugestão. Os evals medem isso.
- **Acessibilidade WCAG:** texto alinhado à esquerda, contraste AA, foco visível, alvos de toque ≥ 24 px,
  nada quebra com a letra do sistema no dobro do tamanho, nem em 320 px de largura.
- **Segurança:** todo texto em HTML passa por `escapeHtml`; nada de `onclick=`, `eval` ou `innerHTML` com
  dado não escapado. A CSP é gerada pelo build com o hash dos scripts. Não edite `_headers` à mão:
  edite `config/headers.tpl` ou `build.py`.
- **Sem dependências de produção.** Antes de adicionar um pacote, prove que a biblioteca padrão não resolve.
- **Os três idiomas sempre juntos:** chave nova em `pt.json` entra também em `es.json` e `en.json`.
- **Música:** o botão de fone só acende quando o Spotify confirma. Não tire `'unsafe-eval'` nem os
  domínios do Spotify da CSP sem trocar o player (ADR-005).
- **Pedido do Pedro:** sem tocar música sozinha, sem cursor personalizado, sem efeito magnético.

## Como trabalhar

- TDD: comece pelo teste que falha (`tests/unit/` para regra, `tests/e2e/` para tela).
- Mudança de regra de negócio vai em `domain/` ou `application/`, falando com portas. O DOM fica em `adapters/`.
- Função nova e incompleta entra desligada em `config/flags.json`.
- Commits pequenos na `main` (trunk-based). Mensagem em português, dizendo o porquê.

## Revisão por agentes

Ao terminar uma mudança que mexe na tela, no conteúdo ou na segurança, peça revisão aos agentes de
`.claude/agents/` (`revisor-acessibilidade`, `revisor-seguranca`, `revisor-desempenho`) em paralelo,
corrija o que eles apontarem e só então diga que acabou.

## Comandos

```bash
npm run test:unit     # segundos
npm run build         # unit + integração + dist/
npm run test:e2e      # navegador (precisa de playwright)
npm run evals         # Lighthouse + orçamentos
npm run serve         # dist/ em localhost:8080
```
