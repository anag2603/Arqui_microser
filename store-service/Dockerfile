FROM node:20-slim
WORKDIR /app

COPY shared/package*.json ./shared/
RUN cd shared && npm ci --omit=dev

COPY store-service/package*.json ./store-service/
RUN cd store-service && npm ci --omit=dev

COPY shared ./shared
COPY store-service ./store-service

WORKDIR /app/store-service
CMD ["node", "src/index.js"]
