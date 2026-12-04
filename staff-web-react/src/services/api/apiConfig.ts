const env = import.meta.env

const defaultApi = '/api/v1'

export const STAFF_API_BASE_URL = (
  env.VITE_STAFF_API_BASE_URL?.trim() ||
  env.VITE_API_BASE_URL?.trim() ||
  defaultApi
).replace(/\/+$/, '')

export const CLIENT_APP_URL = (
  env.VITE_CLIENT_APP_URL?.trim() || (env.DEV ? 'http://localhost:5173' : '')
).replace(/\/+$/, '')

export const STAFF_APP_URL = (
  env.VITE_STAFF_APP_URL?.trim() || (env.DEV ? 'http://localhost:5194' : '')
).replace(/\/+$/, '')
