import { setupWorker } from 'msw/browser'
import { handlers, privateHandlers } from './handlers'

const routes = import.meta.env.VITE_ENABLE_MOCKS === 'hybrid' ? privateHandlers : handlers
export const worker = setupWorker(...routes)
