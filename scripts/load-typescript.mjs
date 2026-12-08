// Lets plain Node import the app's TypeScript: it strips the types, adds the
// ".ts" that the app's own imports leave out, and stubs image imports.
// Import this before any .ts file. Used by `pnpm verify` and `pnpm balance`.
import module from "node:module";

if (!module.registerHooks) {
  console.error(
    `This script needs Node 22.15 or later for module.registerHooks. This is Node ${process.version}.`
  );
  process.exit(1);
}

const stubImages = (url, context, nextLoad) =>
  /\.(png|jpg|jpeg|gif|webp|avif|ico|bmp|svg)$/i.test(url)
    ? { format: "module", source: "export default {}", shortCircuit: true }
    : nextLoad(url, context);
const loadTypeScriptAsModules = (url, context, nextLoad) =>
  nextLoad(
    url,
    url.endsWith(".ts") ? { ...context, format: "module-typescript" } : context
  );
// The app's own imports leave out ".ts", as the bundler allows; Node needs it.
const resolveTypeScript = (specifier, context, nextResolve) => {
  const relative = /^\.{1,2}\//.test(specifier);
  const bare = !/\.\w+$/.test(specifier.split("/").at(-1));
  return relative && bare && context.parentURL?.endsWith(".ts")
    ? nextResolve(`${specifier}.ts`, context)
    : nextResolve(specifier, context);
};
module.registerHooks({ load: stubImages });
module.registerHooks({ load: loadTypeScriptAsModules });
module.registerHooks({ resolve: resolveTypeScript });
