// Web Crypto hashes the independent fixture bytes. Neither the fixture nor the
// assertion needs to ask the Git implementation for the expected object ID.
export const utf8 = s => new TextEncoder().encode(s);
export const base64 = data => btoa(String.fromCharCode(...data));
export const unbase64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
export const unhex = hex => Uint8Array.from(hex.match(/../g), byte => parseInt(byte,16));
export function concat(parts) {
  const result = new Uint8Array(parts.reduce((n,p) => n + p.length,0));
  let offset = 0;
  for (const part of parts) { result.set(part,offset); offset += part.length; }
  return result;
}
export async function oid(type, bytes) {
  const raw = concat([utf8(type + " " + bytes.length + "\0"), bytes]);
  const digest = await crypto.subtle.digest("SHA-1", raw);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
}

// Embedded apps cannot use a raw access token. Exercise the scoped request
// path and the public transport separately, with no actual network access.
export const credential = {
  write: true,
  request({repo,path,...options}) {
    return this.handle("https://api.github.com/repos/" + repo + path, {...options,scoped:true});
  },
  handle() { throw Error("The scoped test transport is not configured"); },
};
