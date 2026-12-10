# CareDesk image for Fly.io (Toronto). One image runs either program:
#   clinic app  : node clinic-app/server.js   (fly.toml)
#   owner panel : node owner-panel/server.js  (fly.owner.toml)
# Secrets (DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY, CAREDESK_KEY) are never in the image: they are Fly secrets.

FROM node:24-slim AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json frontend/
RUN cd frontend && npm ci --include=dev
COPY frontend frontend
RUN mkdir -p clinic-app owner-panel && cd frontend && npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/data
COPY clinic-app/package.json clinic-app/package-lock.json clinic-app/
RUN cd clinic-app && npm ci --omit=dev && npm cache clean --force
COPY clinic-app clinic-app
COPY owner-panel owner-panel
COPY --from=build /app/clinic-app/dist clinic-app/dist
COPY --from=build /app/owner-panel/dist owner-panel/dist
# temporary local files (backups before upload); everything lasting is in Supabase
RUN mkdir -p /data && chown node:node /data
USER node
CMD ["node", "clinic-app/server.js"]
