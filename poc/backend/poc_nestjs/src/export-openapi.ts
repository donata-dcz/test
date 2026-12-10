import 'reflect-metadata';
import { writeFileSync } from 'fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { buildOpenApi } from './openapi';

async function main(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  writeFileSync('openapi.json', JSON.stringify(buildOpenApi(app), null, 2));
  await app.close();
}

main();
