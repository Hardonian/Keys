import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { validateBody, validateQuery, validateParams } from '../src/middleware/validation.js';

describe('Zod 4 / Express 5 validation compatibility', () => {
  function app() {
    const app = express();
    app.use(express.json());
    app.post('/body', validateBody(z.object({ flags: z.record(z.string(), z.boolean()) })), (req, res) => res.json(req.body));
    app.get('/query', validateQuery(z.object({ limit: z.coerce.number().int().positive(), enabled: z.string().transform(v => v === 'true') })), (req, res) => res.json(req.query));
    app.get('/params/:id', validateParams(z.object({ id: z.string().uuid() })), (req, res) => res.json(req.params));
    app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(error.statusCode || 500).json({ message: error.message, details: error.context });
    });
    return app;
  }
  it('retains parsed/coerced query values despite the Express 5 getter', async () => {
    const response = await request(app()).get('/query?limit=2&enabled=true');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ limit: 2, enabled: true });
  });
  it('accepts string-keyed records and rejects invalid values with 400', async () => {
    expect((await request(app()).post('/body').send({ flags: { cli: true } })).status).toBe(200);
    const response = await request(app()).post('/body').send({ flags: { cli: 'yes' } });
    expect(response.status).toBe(400);
    expect(response.body.details.errors[0].path).toBe('flags.cli');
  });
  it('rejects invalid query and path inputs with 400, not 500', async () => {
    expect((await request(app()).get('/query?limit=no&enabled=true')).status).toBe(400);
    expect((await request(app()).get('/params/not-a-uuid')).status).toBe(400);
  });
});
