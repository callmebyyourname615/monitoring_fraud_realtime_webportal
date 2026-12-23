import fs from "node:fs/promises";
export async function load(url, context, nextLoad) {
  if (url.endsWith(".properties?raw")) {
    const file = new URL(url);
    file.search = "";
    return {
      format: "module",
      shortCircuit: true,
      source: `export default ${JSON.stringify(await fs.readFile(file, "utf8"))}`,
    };
  }
  return nextLoad(url, context);
}
