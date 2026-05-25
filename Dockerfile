# ── Stage 1 : Build Angular ──────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps
RUN npm install xlsx-js-style --legacy-peer-deps
COPY . .
ARG BUILD_CONFIGURATION=production
RUN npx ng build --configuration=${BUILD_CONFIGURATION}

# ── Stage 2 : Serve avec Nginx ───────────────────────────────────────────────
FROM nginx:1.25-alpine
RUN rm /etc/nginx/conf.d/default.conf
ARG NGINX_CONF=nginx.prod.conf
COPY nginx/${NGINX_CONF} /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/regularisation-frontend/browser /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
