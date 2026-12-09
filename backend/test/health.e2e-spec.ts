import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.bootstrap';
import { PortfolioService } from '../src/portfolio/portfolio.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Health (e2e)', () => {
  let app: INestApplication;
  let healthyApp: INestApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = mod.createNestApplication();
    configureApp(app, { enableSwagger: false });
    await app.init();

    const healthyModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PortfolioService)
      .useValue({
        getDependencyStatus: jest.fn().mockResolvedValue({
          name: 'mongo',
          ready: true,
        }),
      })
      .overrideProvider(PrismaService)
      .useValue({
        getDependencyStatus: jest.fn().mockResolvedValue({
          name: 'prisma',
          ready: true,
        }),
      })
      .compile();

    healthyApp = healthyModule.createNestApplication();
    configureApp(healthyApp, { enableSwagger: false });
    await healthyApp.init();
  });

  afterAll(async () => {
    await app.close();
    await healthyApp.close();
  });

  it('GET /api/health -> 200', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(response.body).not.toHaveProperty('memory');
    expect(response.body).not.toHaveProperty('uptime');
    expect(response.body).not.toHaveProperty('version');
  });

  it('GET /api/health/ready -> 503 when dependencies are unavailable', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health/ready')
      .expect(503);

    expect(res.body).toEqual(
      expect.objectContaining({
        ok: false,
        ready: false,
        dependencies: expect.objectContaining({
          prisma: expect.objectContaining({ ready: true }),
          mongo: expect.objectContaining({ ready: false }),
        }),
        timestamp: expect.any(String),
      }),
    );
    expect(res.body.dependencies.prisma).not.toHaveProperty('error');
    expect(res.body.dependencies.mongo).not.toHaveProperty('error');
  });

  it('identifies the Render revision on the readiness response', async () => {
    const revision = 'a'.repeat(40);
    const previous = process.env.RENDER_GIT_COMMIT;
    process.env.RENDER_GIT_COMMIT = revision;
    try {
      await request(healthyApp.getHttpServer())
        .get('/api/health/ready')
        .expect(200)
        .expect('x-release-revision', revision)
        .expect('cache-control', 'no-store');
    } finally {
      if (previous === undefined) delete process.env.RENDER_GIT_COMMIT;
      else process.env.RENDER_GIT_COMMIT = previous;
    }
  });

  it('GET /api/health/ready -> 200 when dependencies are healthy', async () => {
    const res = await request(healthyApp.getHttpServer())
      .get('/api/health/ready')
      .expect(200);

    expect(res.body).toEqual({
      ok: true,
      ready: true,
      dependencies: {
        prisma: { name: 'prisma', ready: true },
        mongo: { name: 'mongo', ready: true },
      },
      timestamp: expect.any(String),
    });
  });
});
