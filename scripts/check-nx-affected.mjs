#!/usr/bin/env node
// Template libs (core-lib / order-app / admin-app) were removed.
// Keep this hook entry so pre-commit stays green; smoke-check the app project.

import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const project = resolve(root, "project.json");

if (!existsSync(project)) {
  console.error("project.json missing at repo root");
  process.exit(1);
}

console.log("ok  demo app only (template libs removed)");
