import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './common/http/configure-app.js';
import { loadDotEnv } from './config/dotenv.js';

async function bootstrap() {
  loadDotEnv();
  // AppModule.forRoot() needs DATABASE_URL and fails here, before listening, without it.
  const app = await NestFactory.create(AppModule.forRoot());
  const env = configureApp(app);
  await app.listen(env.port);
}
void bootstrap();
