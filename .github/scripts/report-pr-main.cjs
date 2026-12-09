const targetSeconds = 600;

function duration(seconds) {
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

async function firstDevPull(github, coordinates, release, repository) {
  if (release.head?.ref !== 'dev' || release.head.repo?.full_name.toLowerCase() !== repository) {
    return undefined;
  }

  const commits = await github.paginate('GET /repos/{owner}/{repo}/pulls/{pull_number}/commits', {
    ...coordinates, pull_number: release.number,
  });
  // GitHub caps this endpoint at 250 commits. Do not time a partial release history.
  if (commits.length >= 250 || commits.at(-1)?.sha !== release.head.sha) {
    return undefined;
  }

  let first;
  for (const { sha } of commits) {
    const linked = await github.paginate('GET /repos/{owner}/{repo}/commits/{commit_sha}/pulls', {
      ...coordinates, commit_sha: sha,
    });
    for (const pull of linked) {
      if (pull.base.ref === 'dev' && pull.base.repo.full_name.toLowerCase() === repository &&
          pull.merge_commit_sha === sha && pull.merged_at && pull.created_at &&
          Date.parse(pull.created_at) <= Date.parse(pull.merged_at) &&
          Date.parse(pull.merged_at) <= Date.parse(release.merged_at) &&
          (!first || Date.parse(pull.created_at) < Date.parse(first.created_at))) {
        first = pull;
      }
    }
  }
  return first;
}

module.exports = async function reportPrMain({ github, context, core }) {
  const run = context.payload.workflow_run;
  const { owner, repo } = context.repo;
  const repository = `${owner}/${repo}`.toLowerCase();
  const pulls = await github.paginate('GET /repos/{owner}/{repo}/commits/{commit_sha}/pulls', {
    owner, repo, commit_sha: run.head_sha,
  });
  const matches = pulls.filter(pull =>
    pull.merged_at && pull.merge_commit_sha === run.head_sha &&
    pull.base.ref === run.head_branch && pull.base.repo.full_name.toLowerCase() === repository
  );
  if (matches.length !== 1) {
    await core.summary.addRaw('No matching merged PR could be uniquely identified for this commit.').write();
    return;
  }

  const [pull] = matches;
  const jobs = await github.paginate('GET /repos/{owner}/{repo}/actions/runs/{run_id}/attempts/{attempt_number}/jobs', {
    owner, repo, run_id: run.id, attempt_number: run.run_attempt,
  });
  const smoke = jobs.find(job => job.name === 'production-smoke');
  const ciJobs = jobs.filter(job => job !== smoke && job.conclusion !== 'skipped');
  const startedAt = Date.parse(pull.created_at);
  const mergedAt = Date.parse(pull.merged_at);
  if (!(startedAt <= mergedAt)) {
    const message = `PR #${pull.number} has incomplete or inconsistent timing data.`;
    core.warning(message);
    await core.summary.addRaw(message).write();
    return;
  }

  const ciFinishedAt = Math.max(...ciJobs.map(job => Date.parse(job.completed_at)));
  const ciIsGreen = ciFinishedAt >= mergedAt && ciJobs.every(job => job.conclusion === 'success');
  const verifiedAt = Date.parse(smoke?.steps.find(step =>
    step.name === 'Verify the deployed commit on Vercel and Render' && step.conclusion === 'success'
  )?.completed_at);
  const smokePassed = smoke?.conclusion === 'success' && verifiedAt >= mergedAt;
  const first = await firstDevPull(github, { owner, repo }, pull, repository);
  const devStartedAt = Date.parse(first?.created_at);
  const completedAt = ciIsGreen && smokePassed ? Math.max(ciFinishedAt, verifiedAt) : NaN;
  const total = (completedAt - devStartedAt) / 1000;
  const result = !Number.isFinite(total) ? 'Incomplete' : total < targetSeconds ? 'Within goal' : 'Over goal';
  if (result !== 'Within goal') {
    core.warning(`PR #${pull.number}: ${result.toLowerCase()} for the 10-minute delivery goal.`);
  }

  function timingRow(label, timestamp) {
    const elapsed = from => Number.isFinite(timestamp - from) ? duration((timestamp - from) / 1000) : 'Unconfirmed';
    return `| ${label} | ${elapsed(devStartedAt)} | ${elapsed(startedAt)} |`;
  }

  await core.summary.addRaw([
    `## PR #${pull.number} delivery on ${run.head_branch}`,
    '',
    `| Milestone | ${first ? `First dev PR #${first.number}` : 'First dev PR unconfirmed'} | Release PR #${pull.number} |`,
    '| --- | ---: | ---: |',
    timingRow('Merge to main', mergedAt),
    timingRow('Green main (CI and GHCR)', ciIsGreen ? ciFinishedAt : NaN),
    timingRow('Vercel and Render smoke', smokePassed ? verifiedAt : NaN),
    timingRow('Both green main and production smoke', completedAt),
    '',
    `**${result}** · Goal: under 10m 00s from the first dev PR opening · CI attempt: ${run.run_attempt}`,
  ].join('\n')).write();
};
