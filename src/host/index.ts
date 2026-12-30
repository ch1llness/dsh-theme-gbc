import { createRequire } from 'node:module';
import { PACKAGE_NAME } from '../shared/constants.js';
import { DEFAULT_PREFS, INTENSITIES, PRESET_IDS } from '../shared/prefs.js';
import { registerMediaRoutes } from './routes.js';

interface SchemaNodeLike {
  default(value: unknown): SchemaNodeLike;
  volatile?: () => SchemaNodeLike;
}

interface SchemaFactoryLike {
  boolean(): SchemaNodeLike;
  number(): SchemaNodeLike;
  union(items: SchemaNodeLike[]): SchemaNodeLike;
  const(value: unknown): SchemaNodeLike;
  object(fields: Record<string, SchemaNodeLike>): SchemaNodeLike;
}

async function resolveSchemaFactory(): Promise<SchemaFactoryLike | null> {
  try {
    const anchor =
      typeof process.argv[1] === 'string' && process.argv[1] !== ''
        ? process.argv[1]
        : process.execPath;
    const factory = createRequire(anchor)('@deepseek-ai/schemastery') as
      | SchemaFactoryLike
      | { default?: SchemaFactoryLike; Schema?: SchemaFactoryLike };
    const resolved =
      typeof (factory as SchemaFactoryLike)?.object === 'function'
        ? (factory as SchemaFactoryLike)
        : ((factory as { default?: SchemaFactoryLike; Schema?: SchemaFactoryLike })?.default ??
          (factory as { Schema?: SchemaFactoryLike })?.Schema ??
          null);
    if (resolved && typeof resolved.object === 'function') return resolved;
  } catch {
    // Fall through to ESM import.
  }
  try {
    const specifier = '@deepseek-ai/schemastery';
    const mod = (await import(specifier)) as {
      default?: SchemaFactoryLike;
      Schema?: SchemaFactoryLike;
    };
    const factory = mod?.default ?? mod?.Schema ?? null;
    return factory && typeof factory.object === 'function' ? factory : null;
  } catch {
    return null;
  }
}

function makeVolatile(field: SchemaNodeLike): SchemaNodeLike {
  return typeof field.volatile === 'function' ? field.volatile() : field;
}

const Schema = await resolveSchemaFactory();

export const name = PACKAGE_NAME;

export const Config =
  Schema === null
    ? undefined
    : Schema.object({
        enabled: makeVolatile(Schema.boolean().default(DEFAULT_PREFS.enabled)),
        preset: makeVolatile(
          Schema.union(PRESET_IDS.map((id) => Schema.const(id))).default(DEFAULT_PREFS.preset),
        ),
        intensity: makeVolatile(
          Schema.union(INTENSITIES.map((mode) => Schema.const(mode))).default(
            DEFAULT_PREFS.intensity,
          ),
        ),
        wallpaperEnabled: makeVolatile(Schema.boolean().default(DEFAULT_PREFS.wallpaperEnabled)),
        dynamicFx: makeVolatile(Schema.boolean().default(DEFAULT_PREFS.dynamicFx)),
        startupSplash: makeVolatile(Schema.boolean().default(DEFAULT_PREFS.startupSplash)),
        wallpaperOpacity: makeVolatile(Schema.number().default(DEFAULT_PREFS.wallpaperOpacity)),
        glassBlur: makeVolatile(Schema.number().default(DEFAULT_PREFS.glassBlur)),
        chordSyntax: makeVolatile(Schema.boolean().default(DEFAULT_PREFS.chordSyntax)),
        bandStrip: makeVolatile(Schema.boolean().default(DEFAULT_PREFS.bandStrip)),
        easterEggQuotes: makeVolatile(Schema.boolean().default(DEFAULT_PREFS.easterEggQuotes)),
      });

interface HostContextLike {
  fiber?: unknown;
  get?: (key: string) => unknown;
  logger?: { warn?: (msg: string) => void };
  inject?: (
    deps: string[],
    cb: (scope: {
      webServer?: {
        register: (route: {
          kind: 'exact' | 'prefix';
          path: string;
          handler: (req: never, res: never, peer?: unknown) => void | Promise<void>;
        }) => (() => void) | void;
      };
      settings?: { configure?: (opts: { auto: boolean }, fiber?: unknown) => () => void };
      effect?: (fn: () => (() => void) | void, label?: string) => void;
    }) => void,
  ) => void;
}

export function apply(ctx: HostContextLike): void {
  if (typeof ctx?.inject !== 'function') return;

  ctx.inject(['settings'], (scope) => {
    const configure = scope.settings?.configure;
    if (typeof configure !== 'function' || typeof scope.effect !== 'function') return;
    scope.effect(
      () => configure.call(scope.settings, { auto: false }, ctx.fiber),
      `${PACKAGE_NAME}: custom settings presentation`,
    );
  });

  // Expose local HTTP Range streaming + 80MB MP4/WebM live wallpaper upload routes
  ctx.inject(['webServer'], (scope) => {
    registerMediaRoutes(ctx, scope as never);
  });
}
