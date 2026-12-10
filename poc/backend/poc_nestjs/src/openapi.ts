import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export function buildOpenApi(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('AREA POC - NestJS')
    .setVersion('0.1.0')
    .build();
  return SwaggerModule.createDocument(app, config);
}
