# Imagen de la API de CanchaYa para Google Cloud Run.
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Instala solo dependencias de producción (capa cacheable).
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src
COPY database ./database

# Cloud Run inyecta PORT (por defecto 8080). Se ejecuta como usuario sin privilegios.
EXPOSE 8080
USER node
CMD ["node", "src/server.js"]
