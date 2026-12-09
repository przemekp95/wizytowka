const targetSeconds = 600;

function duration(seconds) {
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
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
  const total = ciIsGreen && smokePassed ? (Math.max(ciFinishedAt, verifiedAt) - startedAt) / 1000 : null;
  const result = total === null ? 'Incomplete' : total < targetSeconds ? 'Within goal' : 'Over goal';
  if (result !== 'Within goal') {
    core.warning(`PR #${pull.number}: ${result.toLowerCase()} for the 10-minute delivery goal.`);
  }

  await core.summary.addRaw([
    `## PR #${pull.number} delivery on \`${run.head_branch}\``,
    '',
    '| From PR opening to | Duration |',
    '| --- | ---: |',
    `| Merge | ${duration((mergedAt - startedAt) / 1000)} |`,
    `| Green main (CI and GHCR) | ${ciIsGreen ? duration((ciFinishedAt - startedAt) / 1000) : 'Unconfirmed'} |`,
    `| Vercel and Render smoke | ${smokePassed ? duration((verifiedAt - startedAt) / 1000) : 'Unconfirmed'} |`,
    `| Both green main and production smoke | ${total === null ? 'Unconfirmed' : duration(total)} |`,
    '',
    `**${result}** · Goal: under 10m 00s · CI attempt: ${run.run_attempt}`,
  ].join('\n')).write();
};
