# Ambiente de desenvolvimento e testes reproduzível (o site em produção é estático,
# servido pelo Cloudflare Pages; este contêiner não vai para produção).
#   docker compose run --rm check     → build + todos os testes + evals
#   docker compose up site            → site em http://localhost:8080
FROM mcr.microsoft.com/playwright/python:v1.63.0-noble

# Node 22 (testes unitários, checagem de sintaxe e Lighthouse)
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl \
 && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
 && apt-get install -y --no-install-recommends nodejs \
 && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir "playwright==1.63.0"

# Usuário sem privilégios (o contêiner não roda como root)
RUN useradd --create-home --uid 10001 dev
USER dev
WORKDIR /app
COPY --chown=dev:dev . .

ENV PYTHONDONTWRITEBYTECODE=1
EXPOSE 8080
CMD ["npm", "run", "check"]
