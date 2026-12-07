import { describe, expect, it } from "vitest";
import { compressDex, MIN_SDK_VERSION, setMinSdk } from "./min-sdk";

describe("Android mínimo", () => {
  it("es Android 10 (API 29)", () => {
    expect(MIN_SDK_VERSION).toBe(29);
  });

  it("agrega la propiedad si no está y reemplaza la de la plantilla sin duplicarla", () => {
    const added = setMinSdk([{ type: "comment", value: "plantilla" }]);
    expect(added).toContainEqual({ type: "property", key: "android.minSdkVersion", value: "29" });

    const replaced = setMinSdk([
      { type: "property", key: "android.minSdkVersion", value: "24" },
      { type: "property", key: "newArchEnabled", value: "true" },
    ]);
    const min = replaced.filter((p) => p.type === "property" && p.key === "android.minSdkVersion");
    expect(min).toEqual([{ type: "property", key: "android.minSdkVersion", value: "29" }]);
    expect(replaced).toContainEqual({ type: "property", key: "newArchEnabled", value: "true" });
  });

  it("mantiene los .dex comprimidos para que el APK no crezca, sin repetir el bloque", () => {
    const gradle = "android {\n    packagingOptions {\n        jniLibs {\n        }\n    }\n}";
    const once = compressDex(gradle);
    expect(once).toContain("dex {\n            useLegacyPackaging true\n        }");
    expect(compressDex(once)).toBe(once);
  });
});
