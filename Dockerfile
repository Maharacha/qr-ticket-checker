# Step 1: Build the React app
FROM node:18-alpine AS build

# Set working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the project and build
COPY . .
RUN npm run build

# Step 2: Serve with nginx
FROM nginx:stable-alpine

# Copy the React build output to nginx's public directory
COPY --from=build /app/build /usr/share/nginx/html

# Remove default nginx config and replace with custom (optional)
# COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port and start nginx
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
