# =====================================================================
# Etapa 1: dependencias de producción
# Se instalan acá para que la imagen final no arrastre cachés ni archivos de instalación.
# =====================================================================
FROM node:24.12-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# =====================================================================
# Etapa 2: imagen final (solo lo necesario para ejecutar la API)
# =====================================================================
FROM node:24.12-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# package.json hace falta en runtime ("type": "module" y el script de inicio)
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src

# Carpetas donde la app escribe (logs y uploads), con permisos para el usuario no-root "node".
# No se copian .env, tests, logs ni uploads: ver .dockerignore.
RUN mkdir -p logs uploads && chown node:node logs uploads

USER node

EXPOSE 8080

# Docker marca el contenedor como healthy / unhealthy según el health check de la API
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# node directo (no npm start): recibe bien las señales de Docker
CMD ["node", "src/server.js"]
