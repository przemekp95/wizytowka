import {
  Controller,
  Get,
  Header,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  HealthLiveResponseDto,
  HealthReadyResponseDto,
  HealthResponseDto,
} from './health.openapi.dto';
import { PortfolioService } from './portfolio/portfolio.service';
import { PrismaService } from './prisma/prisma.service';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly portfolioService: PortfolioService,
  ) {}

  @Get('health')
  @ApiOperation({
    summary: 'Get process health snapshot',
  })
  @ApiOkResponse({ type: HealthResponseDto })
  health() {
    return {
      ok: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health/ready')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Get dependency readiness status',
  })
  @ApiOkResponse({ type: HealthReadyResponseDto })
  @ApiServiceUnavailableResponse({ type: HealthReadyResponseDto })
  async ready(@Res({ passthrough: true }) response: Response) {
    const revision = process.env.RENDER_GIT_COMMIT;
    if (revision && /^[0-9a-f]{40}$/.test(revision)) {
      response.setHeader('X-Release-Revision', revision);
    }

    const prisma = await this.prismaService.getDependencyStatus();
    const mongo = await this.portfolioService.getDependencyStatus();
    const dependencies = {
      prisma: { name: prisma.name, ready: prisma.ready },
      mongo: { name: mongo.name, ready: mongo.ready },
    };

    const payload = {
      ok: dependencies.prisma.ready && dependencies.mongo.ready,
      ready: dependencies.prisma.ready && dependencies.mongo.ready,
      dependencies,
      timestamp: new Date().toISOString(),
    };

    if (!payload.ready) {
      throw new ServiceUnavailableException(payload);
    }

    return payload;
  }

  @Get('health/live')
  @ApiOperation({
    summary: 'Get process liveness status',
  })
  @ApiOkResponse({ type: HealthLiveResponseDto })
  live() {
    return {
      ok: true,
      live: true,
      timestamp: new Date().toISOString(),
    };
  }
}
