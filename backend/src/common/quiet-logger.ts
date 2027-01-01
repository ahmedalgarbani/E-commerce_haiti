import { ConsoleLogger } from '@nestjs/common';

const STARTUP_NOISE = new Set(['NestFactory', 'InstanceLoader', 'RoutesResolver', 'RouterExplorer', 'NestApplication']);

/** The framework lists every module and route as it starts. What the owner has to read, such as the first password, would drown in it. */
export class QuietLogger extends ConsoleLogger {
  override log(message: unknown, ...rest: unknown[]): void {
    if (!STARTUP_NOISE.has(String(rest.at(-1)))) super.log(message, ...rest);
  }
}
