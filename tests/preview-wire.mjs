// Compare actual PSSZ payloads for equal synthetic repository previews.
// No network, credentials, page envelopes or storage are included.
// Usage: node tests/preview-wire.mjs PATH_TO_PSIDE PATH_TO_GITHUB_RELEASE
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const [sdk, release] = process.argv.slice(2);
assert(sdk && release, "Pass the PsiDE SDK and GitHub build directories.");
const { PsszSchema } = await import(pathToFileURL(resolve(sdk, "sdk/pql/pssz.js")).href);
const schema = PsszSchema.fromJson(await readFile(resolve(release, "schema/client.json"), "utf8"));
const api = schema.interface("github");
const sizes = [];
function sample(method, args, result) {
  const codec = api.method(method);
  const measure = (t, value) => {
    const bytes = t.encodeChecked(value);
    assert.deepEqual(t.decode(bytes), value);
    return bytes.byteLength;
  };
  sizes.push({ method, request: measure(codec.args, args), response: measure(codec.result, result) });
}

const repo = "acme/repo", grant = new Uint8Array(16).fill(0xbb), job = new Uint8Array(16).fill(0xaa);
const base = { repo, grant, job };
const branches = ["dev", "main"].map((name, i) => ({ name, sha: new Uint8Array(20).fill(i * 17) }));
const sha = branches[1].sha;
const commits = Array.from({ length: 5 }, (_, i) => ({
  sha: new Uint8Array(20).fill(i * 17), summary: "Summary " + i,
}));

// Simulate only the old interface here. Production previews have no JSON envelope.
const hex = id => Buffer.from(id).toString("hex");
const old = { repo, grant: hex(grant), job: hex(job) };
const previous = (op, rows) => sample("execute", { ...old, operation: JSON.stringify(op) },
  JSON.stringify({ status: 200, body: JSON.stringify(rows), headers: {} }));

sample("status", { repo }, JSON.stringify({ ready: true, state: "ready", scope: repo, grant: hex(grant), write: false }));
sample("repository_access", { repo }, { grant, pending: false, declined: false });
previous({ op: "branches", page: 1 }, branches.map(({ name, sha }) => ({ name, commit: { sha: hex(sha) } })));
sample("repository_branches", base, branches);
previous({ op: "history", sha: hex(sha), page: 1 }, commits.map(({ sha, summary }) => ({
  sha: hex(sha), commit: { message: summary + "\nnot shown" },
})));
sample("recent_commits", { ...base, sha }, commits);
for (let i = 0; i < sizes.length; i += 2) {
  assert(sizes[i + 1].request <= sizes[i].request);
  assert(sizes[i + 1].response < sizes[i].response);
}
for (const field of ["job", "grant", "sha"]) {
  const args = { ...base, sha };
  args[field] = args[field].subarray(1);
  assert.throws(() => api.method("recent_commits").args.encodeChecked(args));
}
console.log(JSON.stringify(sizes, null, 2));
