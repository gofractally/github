import type { History } from "./git.mjs";

export interface FetchRequest {
  repo: string;
  path: string;
  method: string;
  body?: string;
  signal: AbortSignal;
}
export function fetchHistory(options: {
  repo: string;
  branch: string;
  head: string;
  signal: AbortSignal;
  progress(message: string): void;
  credential: {request(request: FetchRequest): Promise<Response>};
}): Promise<History & {anchorCount: number}>;
