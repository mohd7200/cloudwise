const { execSync } = require('node:child_process');

function resolveBuildCommit() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) {
    return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  }
  try {
    return execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2000,
    })
      .toString('utf8')
      .trim();
  } catch {
    return '';
  }
}

module.exports = {
  reactStrictMode: true,
  env: {
    BUILD_COMMIT_SHA: resolveBuildCommit(),
  },
  async rewrites() {
    return [
      {
        source: '/health',
        destination: '/api/health',
      },
    ];
  },
};
