import { type ConfigPlugin, withGradleProperties } from "expo/config-plugins";

/**
 * Android mínimo (FIN-405, MASVS-CODE). Android 10 (API 29) es la versión más vieja que todavía
 * recibió parches de seguridad de forma amplia; MobSF marcaba como riesgo alto instalar en Android
 * 7. Decisión del dueño del 7 de diciembre de 2026: se deja por fuera a los teléfonos con Android
 * 7 a 9. El proyecto nativo que genera Expo lee `android.minSdkVersion` de gradle.properties.
 */
export const MIN_SDK_VERSION = 29;

const KEY = "android.minSdkVersion";

type GradleProperty =
  | { readonly type: "property"; readonly key: string; readonly value: string }
  | { readonly type: "comment"; readonly value: string }
  | { readonly type: "empty" };

/** Pone o reemplaza la propiedad, sin duplicarla. */
export function setMinSdk<T extends GradleProperty>(properties: readonly T[]): GradleProperty[] {
  const rest = properties.filter((p) => !(p.type === "property" && p.key === KEY));
  return [...rest, { type: "property", key: KEY, value: String(MIN_SDK_VERSION) }];
}

export const withMinSdk: ConfigPlugin = (config) =>
  withGradleProperties(config, (cfg) => {
    cfg.modResults = setMinSdk(cfg.modResults) as typeof cfg.modResults;
    return cfg;
  });
