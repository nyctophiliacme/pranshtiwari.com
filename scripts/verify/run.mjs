// `pnpm verify`: checks what the built site serves. Run `pnpm build` first.
//
// Each file in checks/ exports a list of [name, check] pairs. A check returns
// nothing when it passes, a string saying what is wrong when it fails, or
// { skip: reason } when it can't run here (Vercel builds have no git history).
import content from "./checks/content.mjs";
import formats from "./checks/formats.mjs";
import game from "./checks/game.mjs";
import look from "./checks/look.mjs";
import page from "./checks/page.mjs";
import photo from "./checks/photo.mjs";
import repo from "./checks/repo.mjs";
import resume from "./checks/resume.mjs";

const checks = [
  ...page,
  ...content,
  ...formats,
  ...look,
  ...photo,
  ...game,
  ...resume,
  ...repo,
];

let failures = 0;
let skipped = 0;
for (const [name, check] of checks) {
  let problem;
  try {
    problem = check();
  } catch (error) {
    problem = error.message;
  }
  if (problem?.skip) {
    skipped++;
    console.log(`skip ${name}: ${problem.skip}`);
    continue;
  }
  if (problem) failures++;
  console.log(problem ? `FAIL ${name}: ${problem}` : `ok   ${name}`);
}
const ran = checks.length - skipped;
console.log(
  `\n${ran - failures} of ${ran} checks pass${skipped ? `, ${skipped} skipped` : ""}.`
);
process.exitCode = failures ? 1 : 0;
