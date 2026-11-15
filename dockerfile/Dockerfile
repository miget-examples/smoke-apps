FROM node:22-alpine
WORKDIR /app
COPY server.js .
ENV PORT=5000
EXPOSE 5000
USER node
CMD ["node", "server.js"]
