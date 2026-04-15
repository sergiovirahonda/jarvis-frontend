import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8081'
export const WS_BASE = import.meta.env.VITE_WS_BASE ?? 'ws://localhost:8081'

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000
})
