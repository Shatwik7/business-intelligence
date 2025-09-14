import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { seeder } from './seed';

async function bootstrap() {
  
  const app = await NestFactory.create(AppModule);
  await seeder()
  app.enableCors(['*']);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
