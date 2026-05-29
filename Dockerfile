# Use official Node.js runtime as a parent image
FROM node:20-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and package-lock.json (if exists)
COPY package*.json ./

# Install dependencies (only production)
RUN npm install --production

# Copy the rest of the application files
COPY . .

# Create uploads directory explicitly and set permissions
RUN mkdir -p uploads && chmod 777 uploads

# Expose port 3000 to the outside world
EXPOSE 3000

# Define environment variables
ENV PORT=3000
ENV NODE_ENV=production

# Command to run the application
CMD ["node", "server.js"]
