FROM node:22-alpine
WORKDIR /app
COPY worker.mjs ./worker.mjs
USER node
CMD ["node", "worker.mjs"]
