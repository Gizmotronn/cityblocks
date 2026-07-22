FROM node:22.13-bookworm-slim

WORKDIR /app

ENV EXPO_NO_TELEMETRY=1
ENV EXPO_DEVTOOLS_LISTEN_ADDRESS=0.0.0.0

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 8081

CMD ["npm", "start", "--", "--port", "8081"]
