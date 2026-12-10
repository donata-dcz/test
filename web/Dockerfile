
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VITE_API_URL=""
ARG APP_VERSION=""
ENV VITE_API_URL=$VITE_API_URL \
    APP_VERSION=$APP_VERSION \
    VITE_ENABLE_MOCKS=false
RUN npm run build
RUN API_ORIGIN=$(node -p "process.env.VITE_API_URL ? new URL(process.env.VITE_API_URL).origin : ''") \
    && sed "s|__API_ORIGIN__|$API_ORIGIN|" docker/security-headers.conf > security-headers.conf

FROM nginxinc/nginx-unprivileged:1.29-alpine
ARG APP_VERSION=""
LABEL org.opencontainers.image.title="area-web" \
      org.opencontainers.image.revision=$APP_VERSION
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
