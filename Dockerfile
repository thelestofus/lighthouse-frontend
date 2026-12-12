FROM node:24-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_DATA_SOURCE=fixtures
ARG VITE_AUTH_MODE=demo
ARG VITE_KEYCLOAK_URL=
ARG VITE_KEYCLOAK_REALM=lighthouse
ARG VITE_KEYCLOAK_CLIENT_ID=lighthouse-frontend
ENV VITE_DATA_SOURCE=$VITE_DATA_SOURCE \
    VITE_AUTH_MODE=$VITE_AUTH_MODE \
    VITE_KEYCLOAK_URL=$VITE_KEYCLOAK_URL \
    VITE_KEYCLOAK_REALM=$VITE_KEYCLOAK_REALM \
    VITE_KEYCLOAK_CLIENT_ID=$VITE_KEYCLOAK_CLIENT_ID
RUN if [ "$VITE_AUTH_MODE" = keycloak ] && [ -z "$VITE_KEYCLOAK_URL" ]; then echo "VITE_KEYCLOAK_URL is required when VITE_AUTH_MODE=keycloak" >&2; exit 1; fi
RUN npm run build

FROM alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
RUN apk --no-cache upgrade && apk add --no-cache nginx=1.30.9-r0
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD wget -q --spider http://127.0.0.1:8080/index.html || exit 1
ENTRYPOINT ["/usr/sbin/nginx", "-g", "daemon off;"]
