import type { IncomingMessage, ServerResponse } from 'http';
import app from '../server/server';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    return (app as any)(req, res);
  } catch (err: any) {
    console.error('[Vercel Handler Error]', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: false, error: err?.message || 'Internal Server Error' }));
    }
  }
}
