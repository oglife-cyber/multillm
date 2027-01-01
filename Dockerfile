# Small-host image: release/ is already built, so nothing is installed or compiled here.
# After changing source code, run scripts/make-release.sh and commit release/.
FROM node:24-alpine
WORKDIR /app
COPY release/ ./
ENV NODE_ENV=production PORT=3001 MALLOC_ARENA_MAX=2
EXPOSE 3001
CMD ["node", "--max-old-space-size=56", "--max-semi-space-size=1", "start.mjs"]
