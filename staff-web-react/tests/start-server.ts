import { createServer } from 'vite'

export default async function startServer() {
  const server = await createServer({
    server: { host: '127.0.0.1', port: 5196, strictPort: true },
    logLevel: 'error',
  })
  await server.listen()
  return async () => {
    await server.close()
  }
}
