FROM node:22-alpine
WORKDIR /app
COPY package.json LICENSE README.md ./
COPY bin ./bin
RUN chmod +x ./bin/puresku-mcp.mjs
ENTRYPOINT ["node", "/app/bin/puresku-mcp.mjs"]
