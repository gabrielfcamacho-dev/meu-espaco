# Front-end Angular (frontend/) servido pelo nginx em 127.0.0.1:8765.
# Contexto de build: a raiz do projeto (veja docker/compose.yaml).

# --- Etapa 1: compila o Angular ---------------------------------------------
FROM node:24-alpine AS build

WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npx ng build --configuration production

# --- Etapa 2: nginx com o build e o proxy para a API ------------------------
FROM nginx:stable-alpine

ENV TZ=America/Sao_Paulo

# Substitui o default.conf da imagem (que escutaria na porta 80 do host).
COPY docker/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /frontend/dist/frontend/browser/ /usr/share/nginx/html/

EXPOSE 8765

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8765/ || exit 1
