import test from "node:test";
import { repositoryChecks } from "../scripts/repository-validation.ts";

for (const [name, check] of repositoryChecks) {
  test(name, check);
}
