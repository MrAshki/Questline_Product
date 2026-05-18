import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./common/filters/api-exception.filter";
import { API_CONFIG, type ApiConfig } from "./config/api-config.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get<ApiConfig>(API_CONFIG);

  app.enableShutdownHooks();
  app.setGlobalPrefix("api");
  app.enableCors({
    origin: config.corsOrigin,
    credentials: true
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true
    })
  );
  app.useGlobalFilters(new ApiExceptionFilter());

  await app.listen(config.port);
}

void bootstrap();
