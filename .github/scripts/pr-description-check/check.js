/**
 * Checks a pull request's title and description against the contributing rules.
 *
 * Reads only the event payload GitHub writes to GITHUB_EVENT_PATH. It must never run or check
 * out code from the pull request: the workflow uses pull_request_target, so forks are untrusted.
 */
const { readFileSync } = require('fs');

const GUIDE_URL =
  'https://github.com/razorpay/blade/blob/master/CONTRIBUTING.md#before-you-open-a-pull-request';

const PROBLEMS = {
  beforeAfter: {
    id: 'before-after',
    title: 'Before / After is empty',
    message:
      'Add screenshots under the "## Before / After" heading in the PR description. If this change does not affect the UI, write "No visual change: <reason>" there. Titles starting with docs, test, chore, ci or build do not need it.',
  },
  linkedIssue: {
    id: 'linked-issue',
    title: 'No linked issue',
    message:
      'Link the issue this PR solves in the PR description, for example "Fixes #123". If there is no issue yet, please open one first. Titles starting with docs, test, chore, ci or build do not need one.',
  },
};

const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const BEFORE_AFTER_HEADING = /^(#{1,6})\s*before\s*(?:\/|&|and)\s*after\b/i;
const HEADING = /^(#{1,6})\s/;
const TEMPLATE_CELL = /^(?:story|before|after|:?-+:?)$/i;
const MEDIA = /!\[|<img|<video|https?:\/\//i;
const ISSUE_REFERENCE = /(?:^|[^\w&])#[1-9]\d*\b|\/issues\/\d+/;
const MAINTENANCE_TITLE = /^(?:docs|test|chore|ci|build)(?:\([^()]+\))?!?:/;
const CI_SCOPE_TITLE = /^\w+\(ci\)!?:/;

const hasContent = (line) => {
  const text = line.trim();
  if (HEADING.test(text)) return false;
  if (!text.startsWith('|')) return /\w/.test(text);
  if (MEDIA.test(text)) return true;

  // The first cell only names the story, so it does not count as a before or an after.
  const [, ...cells] = text.split('|').slice(1);
  return cells.some((cell) => /\w/.test(cell) && !TEMPLATE_CELL.test(cell.trim()));
};

const hasBeforeAfter = (description) => {
  const lines = description.split(/\r?\n/);
  const start = lines.findIndex((line) => BEFORE_AFTER_HEADING.test(line));
  if (start === -1) return false;

  const level = lines[start].match(BEFORE_AFTER_HEADING)[1].length;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => (line.match(HEADING)?.[1].length ?? Infinity) <= level);
  return rest.slice(0, end === -1 ? undefined : end).some(hasContent);
};

const findProblems = ({ title, body, user, head, base }) => {
  // Razorpay branches live in this repo. author_association is not used to spot outsiders
  // because it hides members whose org membership is private.
  const isFromFork = head.repo?.full_name !== base.repo.full_name;
  const isRelease = !isFromFork && head.ref.startsWith('changeset-release/');
  if (user.type === 'Bot' || isRelease) return [];

  const description = (body ?? '').replace(HTML_COMMENT, '');
  const isMaintenance = MAINTENANCE_TITLE.test(title);
  // The payload has no list of changed files, so the title decides whether the UI can change.
  const canChangeUI = !isMaintenance && !CI_SCOPE_TITLE.test(title);
  const problems = [];
  if (canChangeUI && !hasBeforeAfter(description)) problems.push(PROBLEMS.beforeAfter);
  if (isFromFork && !isMaintenance && !ISSUE_REFERENCE.test(description)) {
    problems.push(PROBLEMS.linkedIssue);
  }
  return problems;
};

const main = () => {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const problems = findProblems(event.pull_request);

  problems.forEach(({ title, message }) => {
    console.log(`::error title=${title}::${message} Guide: ${GUIDE_URL}`);
  });
  if (problems.length > 0) {
    process.exitCode = 1;
  } else {
    console.log('PR description looks good.');
  }
};

if (require.main === module) main();

module.exports = { findProblems };
