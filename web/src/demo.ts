export const demoMode = import.meta.env.DEV && ['true', 'hybrid'].includes(import.meta.env.VITE_ENABLE_MOCKS ?? '')
