FROM node:24.12-alpine
WORKDIR /app

# Dependencias primero (aprovecha la caché de Docker)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Código de la app (no se copian .env, tests, logs ni uploads: ver .dockerignore)
COPY src ./src

ENV NODE_ENV=production
ENV PORT=8080

# Carpetas donde la app escribe (logs y uploads) con permisos para el usuario "node".
# Sin esto, el usuario no-root no puede crear los archivos de log ni guardar uploads.
RUN mkdir -p logs uploads && chown -R node:node /app
USER node

EXPOSE 8080

# Docker marca el contenedor como healthy / unhealthy según el health check de la API
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# node directo (no npm start): recibe bien las señales de Docker
CMD ["node", "src/server.js"]