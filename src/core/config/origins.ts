export const frontendUrl = () => (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
export const allowedOrigins = () => (process.env.CORS_ORIGINS || frontendUrl()).split(',').map(s => s.trim()).filter(Boolean);
