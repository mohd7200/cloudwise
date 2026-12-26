import { execSync } from 'node:child_process';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const ROLL_NO = process.env.ROLL_NO || '2500320100727';
const PROBLEM_NUMBER = 2;

function getCommitHash() {
  const envCommit =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.BUILD_COMMIT_SHA ||
    process.env.GIT_COMMIT ||
    process.env.COMMIT_SHA;
  if (envCommit) return envCommit.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2000,
    })
      .toString('utf8')
      .trim();
  } catch {
    return 'unknown';
  }
}

export async function GET() {
  return NextResponse.json({
    roll_no: ROLL_NO,
    problem: PROBLEM_NUMBER,
    commit: getCommitHash(),
    status: 'ok',
    service: 'cloudwise',
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    timestamp: new Date().toISOString(),
  });
}
