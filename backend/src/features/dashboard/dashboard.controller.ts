import { Controller, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentUser } from '../auth/access.js';
import type { SignedInUser } from '../auth/sessions.service.js';
import { DashboardService } from './dashboard.service.js';

const query = z.object({ days: z.coerce.number().int().min(1).max(365).default(30) });

@Controller('admin')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('dashboard')
  @Allow('dashboard.view')
  overview(@Query(new ZodPipe(query)) { days }: z.infer<typeof query>) {
    return this.dashboard.overview(days);
  }

  @Get('pulse')
  @Allow()
  pulse(@CurrentUser() user: SignedInUser) {
    return this.dashboard.pulse(user.permissions);
  }
}
