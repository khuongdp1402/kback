import { LocalDiskStorageProvider } from "./local-disk";
import type { StorageProvider } from "./types";

export type { StorageProvider, PutObjectInput, PutObjectResult } from "./types";

let cached: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (cached) return cached;

  cached = new LocalDiskStorageProvider();
  return cached;
}
