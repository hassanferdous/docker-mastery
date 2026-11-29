import { serve } from '@hono/node-server';
import { Hono } from 'hono';
const app = new Hono();
app.get('/', (c) => {
    return c.text('Hello Hono!');
});
app.get('/health', (c) => {
    return c.json({
        message: 'OK. The server is healthy',
    }, 200);
});
serve({
    fetch: app.fetch,
    port: Number(process.env.PORT) || 8000,
}, (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
});
