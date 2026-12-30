# Jogo do ambiente de teste (spec D-211): build de produção com o laboratório,
# servida pelo nginx. O contexto é o último commit, enviado por
# scripts/test-env.mjs.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# A API fica em /api para não disputar /lab com a tela do laboratório.
ENV VITE_API_URL=/api VITE_USE_MOCKS=false VITE_INCLUDE_LAB=true
RUN npx vite build

FROM nginx:alpine
COPY test-env/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
