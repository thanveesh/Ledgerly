FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm ci --omit=dev
ENV NODE_ENV=production PORT=3000 DATA_FILE=/data/db.json
VOLUME /data
EXPOSE 3000
CMD ["node", "backend/server.js"]
