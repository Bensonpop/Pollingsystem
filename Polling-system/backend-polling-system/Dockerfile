# Use Node.js official image (debian-based for faster builds)
FROM node:18

# Set working directory
WORKDIR /usr/src/app

# Install system dependencies needed for native modules like bcrypt
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose API port
EXPOSE 3000

# Run the app
CMD ["npm", "run", "start:dev"]
