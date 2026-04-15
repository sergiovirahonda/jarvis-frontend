# Jarvis Frontend - AGENTS.md

## What this is
Electron + React + TypeScript frontend for the Jarvis personal AI assistant.
Connects to jarvis-backend API at http://localhost:8081.

## Architecture - mirrors Brainwave GCS frontend
DDD-inspired structure:
- domain/          - TypeScript types mirroring API entities
- infrastructure/  - API clients (Axios) and WebSocket client
- application/     - Zustand stores (client state)
- interface/       - React components and panels

## Key conventions
- pnpm exclusively - never npm or yarn
- Strict TypeScript - no any, no implicit returns
- Tailwind only - no inline styles, no CSS modules
- jarvis-* design tokens - defined in tailwind.config.js
- Full screen panels - no sidebar, top nav switches panels
- Always-on VAD - WebSocket voice stays open, mute button silences mic
- Geist font for UI, JetBrains Mono for technical values

## API connection
- REST: http://localhost:8081 (VITE_API_BASE)
- WebSocket: ws://localhost:8081 (VITE_WS_BASE)

## Running
pnpm install
cp .env.example .env
pnpm dev
