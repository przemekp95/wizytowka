import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const backendPackage = require('../../package.json') as {
  engines?: { node?: string };
};

const workspacePackage = require('../../../package.json') as {
  engines?: { node?: string };
};

describe('backend tooling compatibility', () => {
  it('uses the workspace Node 26 runtime for local development', () => {
    expect(backendPackage.engines?.node).toBe('26.x');
    expect(workspacePackage.engines?.node).toBe(backendPackage.engines?.node);
    expect(
      readFileSync(resolve(__dirname, '../../../.nvmrc'), 'utf8').trim(),
    ).toBe('26');
  });

  it('does not present the local compose stack as a production deployment', () => {
    const compose = readFileSync(
      resolve(__dirname, '../../../docker-compose.yml'),
      'utf8',
    );

    expect(compose).not.toContain('profiles: ["dev", "staging", "prod"]');
    expect(compose).not.toContain('POSTGRES_PASSWORD: super_tajne_haslo');
    expect(compose).not.toContain('MONGO_INITDB_ROOT_PASSWORD: root');
    expect(compose).not.toContain('GF_SECURITY_ADMIN_PASSWORD=admin');
  });
});
