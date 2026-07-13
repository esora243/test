export function requiredEnv(name: string, env: NodeJS.ProcessEnv = process.env): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

export function publicAssetUrlFor(objectPath: string, env: NodeJS.ProcessEnv = process.env): string {
  const baseUrl = requiredEnv("GCS_PUBLIC_ASSET_BASE_URL", env);
  return `${baseUrl.replace(/\/+$/, "")}/${objectPath}`;
}
