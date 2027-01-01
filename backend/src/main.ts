import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppModule } from './app.module.js';
import { env } from './config/env.js';

const SAMPLES_DIR = fileURLToPath(new URL('../samples', import.meta.url));

const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });

app.set('trust proxy', env.TRUSTED_PROXY_HOPS);
app.disable('x-powered-by');
app.use(helmet());
app.use(cookieParser());
app.useBodyParser('json', { limit: '300kb' });
app.setGlobalPrefix('api');

// Picture names are never reused, so browsers may keep them for good.
const pictures = { maxAge: '365d', immutable: true, index: false, fallthrough: false } as const;
await mkdir(env.UPLOADS_DIR, { recursive: true });
app.useStaticAssets(resolve(env.UPLOADS_DIR), { ...pictures, prefix: '/uploads' });
app.useStaticAssets(SAMPLES_DIR, { ...pictures, prefix: '/samples' });

app.enableShutdownHooks();
await app.listen(env.PORT, '0.0.0.0');
new Logger('API').log(`Listening on port ${env.PORT}`);
