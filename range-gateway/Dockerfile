# The gateway itself. It talks to Docker only through the socket proxy
# (DOCKER_HOST=tcp://docker-proxy:2375), never through a mounted docker.sock.
FROM docker:27-cli
RUN apk add --no-cache nodejs
WORKDIR /app
COPY package.json ./
COPY src ./src
RUN addgroup -S gateway && adduser -S -G gateway gateway \
 && mkdir /data && chown gateway:gateway /data
# Invite codes live in /data (a named volume, so they survive restarts).
USER gateway
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
# The base image prefixes commands with "docker"; run node directly instead.
ENTRYPOINT []
CMD ["node", "src/server.mjs"]
