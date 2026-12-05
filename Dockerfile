FROM node:24-slim

WORKDIR /app
ENV NODE_ENV=production
ENV LETSGO_DATA_DIR=/data

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "run", "start"]
