import type { CatalogData } from "./contracts.js";

export const query: {
  request(): Uint8Array;
  read(answer: Uint8Array):
    | {kind: "data"; data: CatalogData; errors?: {message: string}[]}
    | {kind: "error"; errors: {message: string}[]};
};
