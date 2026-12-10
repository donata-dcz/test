import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { buildOpenApi } from '../src/openapi';

describe('GET /ping', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns exactly {"status":"ok"}', async () => {
    const res = await request(app.getHttpServer()).get('/ping').expect(200);
    expect(res.body).toStrictEqual({ status: 'ok' });
  });

  it('is documented in the OpenAPI spec', () => {
    expect(buildOpenApi(app).paths['/ping']).toBeDefined();
  });
});
