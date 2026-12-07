import { type ConfigPlugin, withAppBuildGradle, withGradleProperties } from "expo/config-plugins";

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

/**
 * Con minSdk 28 o más, el plugin de Android guarda los .dex sin comprimir y el APK crece unos 5 MB.
 * El APK se reparte directo (beta y GitHub Releases), así que su tamaño es lo que se descarga: se
 * mantienen comprimidos, como con Android 7.
 */
export function compressDex(gradle: string): string {
  if (gradle.includes("dex {\n            useLegacyPackaging true")) return gradle;
  return gradle.replace(
    "packagingOptions {",
    "packagingOptions {\n        dex {\n            useLegacyPackaging true\n        }",
  );
}

export const withMinSdk: ConfigPlugin = (config) =>
  withAppBuildGradle(
    withGradleProperties(config, (cfg) => {
      cfg.modResults = setMinSdk(cfg.modResults) as typeof cfg.modResults;
      return cfg;
    }),
    (cfg) => {
      cfg.modResults.contents = compressDex(cfg.modResults.contents);
      return cfg;
    },
  );
