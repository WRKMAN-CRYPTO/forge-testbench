FROM node:22.16.0-bookworm-slim
WORKDIR /app
COPY *.cjs index.html ./
RUN node test.cjs && node test-art.cjs && node test-music.cjs && node test-server.cjs && node test-host.cjs
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node","host.cjs"]
