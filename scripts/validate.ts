import { repositoryChecks } from "./repository-validation.ts";

for (const [name, check] of repositoryChecks) {
  await check();
  console.log(`✓ ${name}`);
}

console.log(`Repository validation passed (${repositoryChecks.length} checks).`);
