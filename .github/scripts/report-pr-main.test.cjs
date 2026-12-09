const assert = require('node:assert/strict');
const test = require('node:test');
const report = require('./report-pr-main.cjs');

const repository = { full_name: 'owner/site' };
const time = seconds => new Date(Date.UTC(2026, 11, 9, 10, 0, seconds)).toISOString();
const release = {
  number: 30,
  created_at: time(320),
  merged_at: time(440),
  merge_commit_sha: 'main-sha',
  head: { ref: 'dev', sha: 'dev-second', repo: repository },
  base: { ref: 'main', repo: repository },
};

function feature(number, commit, openedAt, mergedAt) {
  return {
    number,
    created_at: time(openedAt),
    merged_at: time(mergedAt),
    merge_commit_sha: commit,
    base: { ref: 'dev', repo: repository },
  };
}

async function render({ ciAt = 598, smokeAt = 590, commits = ['dev-first', 'dev-second'] } = {}) {
  const linked = {
    'main-sha': [release],
    'dev-first': [feature(20, 'dev-first', 0, 110)],
    'dev-second': [feature(21, 'dev-second', 30, 200)],
  };
  const jobs = [
    { name: 'publish-images', conclusion: 'success', completed_at: time(ciAt) },
    {
      name: 'production-smoke',
      conclusion: smokeAt ? 'success' : 'failure',
      steps: smokeAt ? [{
        name: 'Verify the deployed commit on Vercel and Render',
        conclusion: 'success',
        completed_at: time(smokeAt),
      }] : [],
    },
  ];
  let summary;
  const warnings = [];
  const github = {
    async paginate(path, input) {
      if (path.endsWith('/jobs')) return jobs;
      if (path.endsWith('/commits')) return commits.map(sha => ({ sha }));
      return linked[input.commit_sha] || [];
    },
  };
  await report({
    github,
    context: {
      repo: { owner: 'owner', repo: 'site' },
      payload: { workflow_run: { id: 1, run_attempt: 1, head_sha: 'main-sha', head_branch: 'main' } },
    },
    core: {
      warning: message => warnings.push(message),
      summary: { addRaw(text) { summary = text; return this; }, async write() {} },
    },
  });
  return { summary, warnings };
}

test('times the complete delivery from the earliest associated dev PR', async () => {
  const { summary } = await render();
  assert.match(summary, /First dev PR #20/);
  assert.match(summary, /\| Green main \(CI and GHCR\) \| 9m 58s \| 4m 38s \|/);
  assert.match(summary, /\| Vercel and Render smoke \| 9m 50s \| 4m 30s \|/);
  assert.match(summary, /\*\*Within goal\*\*/);
});

test('classifies exactly ten minutes as over the goal even if the release PR alone is within it', async () => {
  const { summary, warnings } = await render({ ciAt: 600 });
  assert.match(summary, /\*\*Over goal\*\*/);
  assert.equal(warnings.length, 1);
});

test('reports an incomplete delivery when there is no attributable dev PR or no production smoke', async () => {
  for (const options of [{ commits: [] }, { smokeAt: null }]) {
    const { summary } = await render(options);
    assert.match(summary, /\*\*Incomplete\*\*/);
  }
});
