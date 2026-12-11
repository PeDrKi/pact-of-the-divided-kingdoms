# Ảnh Docker cho lớp chạy Node: trang game, API, WebSocket và SQLite trong một tiến trình.
# Dữ liệu nằm ở /data; gắn ổ đĩa vào đó để không mất khi khởi động lại.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8787 DB_FILE=/data/pdk.sqlite
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY shared ./shared
COPY backend ./backend
COPY --from=build /app/frontend/dist ./frontend/dist
VOLUME /data
EXPOSE 8787
CMD ["node", "backend/node/server.ts"]
