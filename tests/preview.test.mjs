import { assert, suite } from "./spec.mjs";
import raw from "../deps/github/client-api.json?raw";
import docs from "../docs/api-reference.json?raw";
const schema = JSON.parse(raw);
const preview = suite("Typed read access");
const method = name => schema.methods.find(m => m.interface === "github" && m.name === name);

preview("Repository previews use explicit fields and read-only operations", () => {
  for (const [name, args, result] of [
    ["request_repository", ["repo"], "Vec<u8>"],
    ["repository_access", ["repo"], "RepoAccess"],
    ["poll_repository", ["id"], "RepoAccess"],
    ["repository_branches", ["repo","grant","job"], "Vec<BranchTip>"],
    ["recent_commits", ["repo","grant","job","sha"], "Vec<CommitSummary>"],
  ]) {
    const fn = method(name);
    assert.deepEqual(fn.args.map(a => a.name), args);
    assert.equal(fn.result, result);
    for (const arg of fn.args) assert.equal(arg.type, arg.name === "repo" ? "String" : "Vec<u8>");
  }
  assert.equal(method("recent_commits").args[3].type, "Vec<u8>");
  const fields = name => schema.types.find(t => t.name === name).signature;
  assert.equal(fields("BranchTip"), "{ name: String, sha: Vec<u8> }");
  assert.equal(fields("CommitSummary"), "{ sha: Vec<u8>, summary: String }");
  assert.equal(fields("RepoAccess"), "{ grant: Option<Vec<u8>>, pending: bool, declined: bool }");
});

preview("API notes are paired to the same schema as the plugin", async () => {
  const reference = JSON.parse(docs);
  const notes = reference.schemas["schema/client-api.json"];
  assert.equal(reference.files["schema/client-api.json"], notes.sha256);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)));
  assert.equal(notes.sha256, Array.from(hash, n => n.toString(16).padStart(2, "0")).join(""));
  for (const name of ["request_repository", "repository_access", "poll_repository", "repository_branches", "recent_commits"]) {
    const entry = notes.entries["Client/github/" + name];
    assert.deepEqual(Object.keys(entry.params), method(name).args.map(a => a.name));
    assert.ok(entry.returns);
  }
});
