FROM node:18-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Run with Express instead of nginx or serve
FROM node:18-alpine
WORKDIR /app

COPY --from=build /app/build ./build
COPY server.js .
RUN npm install express

EXPOSE 3000
CMD ["node", "server.js"]
