# Deployment Guide

### Frontend
- Build command: `npm run build` inside `/frontend`.
- Output: `/frontend/dist` static assets ready for Nginx/Vercel/Cloudflare Pages.

### Backend
- Build command: `npm run build` inside `/backend`.
- Production start: `npm start` (`node dist/server.js`).
