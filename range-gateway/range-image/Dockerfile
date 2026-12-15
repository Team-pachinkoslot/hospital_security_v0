# Sandbox image for one exercise. Only busybox tools; no compilers, no network
# tools, no package manager use at runtime. Runs as uid 1000 with a read-only
# root filesystem (see src/docker.mjs for the run flags).
FROM alpine:3.21

RUN apk add --no-cache coreutils grep findutils tzdata \
 && rm -rf /var/cache/apk/* /sbin/apk /usr/bin/wget /usr/bin/nc /usr/bin/ssl_client \
 && addgroup -g 1000 analyst \
 && adduser -D -u 1000 -G analyst -h /home/analyst -s /sbin/nologin analyst \
 && mkdir -p /var/log/range \
 && chown analyst:analyst /var/log/range

ENV TZ=Asia/Tokyo LANG=C.UTF-8
COPY --chown=analyst:analyst README.txt /home/analyst/README.txt
USER 1000:1000
WORKDIR /home/analyst
CMD ["sleep", "infinity"]
