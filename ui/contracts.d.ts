// The SDK derives method names and wire arguments from the deployed plugin.
// Each String response below carries a JSON payload specific to that method.
import type { Methods } from "@psibase/github";

export interface Source { repo: string; write: boolean }
export interface Connection extends Source {
  grants: {app: string; write: boolean; repo?: string}[];
}
export interface CatalogData {
  user: string;
  connections: Connection[];
  generation: string;
}
export interface Identity { login: string; id: string }
export interface Profile extends Identity {
  name?: string;
  bio?: string;
  company?: string;
  location?: string;
  followers?: number;
  following?: number;
}
export type AccessRequest = {user: string; app: string} & (
  | {kind: "identity"; usable: true; state: "ready"; connection: string; identity: Identity}
  | {kind: "identity"; usable: false; state: "upgrade"; connection: string}
  | {kind: "identity"; usable: false; state: "error" | "missing"; connection: string | null}
  | {kind?: undefined; usable: boolean; connection: string | null; repo: string; write: boolean}
);
type Setup = {pending: true; ticket: string} | {pending?: false; ready: boolean};
type Replies = {
  settings: {user: string; repos: Connection[]; generation: string};
  request: AccessRequest;
  profile: {state:"ready"; profile:Profile} | {state:"upgrade"} | {state:"error"; status:number};
  connect: Setup;
  extend_profile: Setup;
  browse: {status: number; headers: Record<string, string>; body: string};
  git_repo: unknown;
  decide: void;
  disconnect: void;
  revoke: void;
};

export type Method = keyof Replies;
export type Args<K extends Method> = keyof Methods[K]["args"] extends never
  ? [args?: Methods[K]["args"]] : [args: Methods[K]["args"]];
export type Call = <K extends Method>(method: K, ...args: Args<K>) => Promise<Replies[K]>;
export interface Account {
  id: number;
  user: string;
  session: number;
  signal: AbortSignal;
  close(): void;
  current(): boolean;
  call: Call;
  changed(): Promise<void>;
  retry(): void;
}
export type Catalog =
  | {account: null; connections: null; error?: false}
  | {account: Account; connections: null; error?: boolean}
  | {account: Account; connections: Connection[]; generation?: string; error?: false};

// A repository-specific connection can appear before metadata is available.
export interface Repo {
  full_name: string;
  default_branch?: string;
  organization?: boolean;
  private?: boolean;
  archived?: boolean;
  fork?: boolean;
  description?: string;
  language?: string;
  stargazers_count?: number;
  pushed_at?: string;
}
export interface Branch { name: string; commit: {sha: string}; protected?: boolean }
export interface PathEntry { path: string; sha: string }
export type TreeEntry = PathEntry & (
  | {type: "blob"; size: number}
  | {type: "tree" | "commit"; size?: number}
);
export interface GitBlob { encoding: string; content: string }
interface CommitDescription { message: string; author?: {name: string; date: string} }
export interface Reads {
  repositories: [{page: number}, Repo[]];
  branches: [{page: number}, Branch[]];
  history: [{page: number; sha: string}, {sha: string; commit: CommitDescription}[]];
  commit: [{sha: string}, CommitDescription & {tree: {sha: string}}];
  tree: [{sha: string; recursive: false}, {truncated: boolean; tree: TreeEntry[]}];
  blob: [{sha: string}, GitBlob];
}
export type Read<K extends keyof Reads> = {op: K} & Reads[K][0];
