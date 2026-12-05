import { execFileSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";

test("importing sensor.mjs is side-effect-free and exposes SOURCE", async () => {
  const mod = await import("./sensor.mjs");
  assert.equal(typeof mod.SOURCE, "string");
  assert.ok(new URL(mod.SOURCE).host.length > 0);
});

test("rejects unsafe SAMPLE_DESCRIPTOR values", () => {
  for (const bad of ["../escape", "/etc/passwd", "foo/bar", "UPPER", ".hidden"]) {
    assert.throws(
      () =>
        execFileSync(process.execPath, ["sensor.mjs"], {
          env: { ...process.env, SAMPLE_DESCRIPTOR: bad },
          stdio: "pipe",
        }),
      /Invalid SAMPLE_DESCRIPTOR/,
      `expected ${JSON.stringify(bad)} to be rejected`,
    );
  }
});
