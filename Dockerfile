FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY shared shared
COPY server server
COPY client client
CMD ["npm","run","server"]
