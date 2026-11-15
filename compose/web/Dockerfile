FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
RUN npm install --omit=dev
ENV PORT=5000
EXPOSE 5000
USER node
CMD ["node", "server.js"]
