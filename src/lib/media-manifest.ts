import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { MediaManifest } from "./media-variants-model";
let manifest:MediaManifest|undefined;
/** Build artifact only: no per-image API, database lookup or runtime resizing. */
export function getMediaManifest():MediaManifest {
  if(manifest)return manifest;
  try { manifest=JSON.parse(readFileSync(join(process.cwd(),"public/media-derived/manifest.json"),"utf8")); }
  catch { manifest={}; }
  return manifest!;
}
