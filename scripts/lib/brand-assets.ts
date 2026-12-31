export const BRAND_ASSET_PATHS = {
  developmentIconComposerProject: "assets/nexuscode",
  developmentIosIconPng: "assets/nexuscode/icon.png",
  developmentUniversalIconPng: "assets/nexuscode/icon.png",

  productionIconComposerProject: "assets/nexuscode",
  productionIosIconPng: "assets/nexuscode/icon.png",
  productionMacIconPng: "assets/nexuscode/icon.png",
  productionLinuxIconPng: "assets/nexuscode/icon.png",
  productionWindowsIconIco: "assets/nexuscode/icon.ico",
  productionWebFaviconIco: "apps/web/public/favicon.ico",
  productionWebFavicon16Png: "apps/web/public/favicon-16x16.png",
  productionWebFavicon32Png: "apps/web/public/favicon-32x32.png",
  productionWebAppleTouchIconPng: "apps/web/public/apple-touch-icon.png",
  productionWebIcon192Png: "apps/web/public/icon-192x192.png",
  productionWebIcon512Png: "apps/web/public/icon-512x512.png",

  nightlyIconComposerProject: "assets/nexuscode",
  nightlyIosIconPng: "assets/nexuscode/icon.png",
  nightlyMacIconPng: "assets/nexuscode/icon.png",
  nightlyLinuxIconPng: "assets/nexuscode/icon.png",
  nightlyWindowsIconIco: "assets/nexuscode/icon.ico",
  nightlyWebFaviconIco: "apps/web/public/favicon.ico",
  nightlyWebFavicon16Png: "apps/web/public/favicon-16x16.png",
  nightlyWebFavicon32Png: "apps/web/public/favicon-32x32.png",
  nightlyWebAppleTouchIconPng: "apps/web/public/apple-touch-icon.png",
  nightlyWebIcon192Png: "apps/web/public/icon-192x192.png",
  nightlyWebIcon512Png: "apps/web/public/icon-512x512.png",

  developmentDesktopIconPng: "assets/nexuscode/icon.png",
  developmentWindowsIconIco: "assets/nexuscode/icon.ico",
  developmentWebFaviconIco: "apps/web/public/favicon.ico",
  developmentWebFavicon16Png: "apps/web/public/favicon-16x16.png",
  developmentWebFavicon32Png: "apps/web/public/favicon-32x32.png",
  developmentWebAppleTouchIconPng: "apps/web/public/apple-touch-icon.png",
  developmentWebIcon192Png: "apps/web/public/icon-192x192.png",
  developmentWebIcon512Png: "apps/web/public/icon-512x512.png",
} as const;

export type WebAssetBrand = "development" | "nightly" | "production" | "nexuscode";

export const WEB_ASSET_CHANNELS = ["latest", "nightly"] as const;

export type WebAssetChannel = (typeof WEB_ASSET_CHANNELS)[number];

export function resolveWebAssetBrandForChannel(channel: WebAssetChannel): WebAssetBrand {
  return channel === "nightly" ? "nightly" : "production";
}

export interface IconOverride {
  readonly sourceRelativePath: string;
  readonly targetRelativePath: string;
}

const WEB_ICON_TARGET_FILENAMES = {
  faviconIco: "favicon.ico",
  favicon16Png: "favicon-16x16.png",
  favicon32Png: "favicon-32x32.png",
  appleTouchIconPng: "apple-touch-icon.png",
  icon192Png: "icon-192x192.png",
  icon512Png: "icon-512x512.png",
} as const;

const WEB_ICON_SOURCE_PATHS_BY_BRAND = {
  development: {
    faviconIco: BRAND_ASSET_PATHS.developmentWebFaviconIco,
    favicon16Png: BRAND_ASSET_PATHS.developmentWebFavicon16Png,
    favicon32Png: BRAND_ASSET_PATHS.developmentWebFavicon32Png,
    appleTouchIconPng: BRAND_ASSET_PATHS.developmentWebAppleTouchIconPng,
    icon192Png: BRAND_ASSET_PATHS.developmentWebIcon192Png,
    icon512Png: BRAND_ASSET_PATHS.developmentWebIcon512Png,
  },
  nightly: {
    faviconIco: BRAND_ASSET_PATHS.nightlyWebFaviconIco,
    favicon16Png: BRAND_ASSET_PATHS.nightlyWebFavicon16Png,
    favicon32Png: BRAND_ASSET_PATHS.nightlyWebFavicon32Png,
    appleTouchIconPng: BRAND_ASSET_PATHS.nightlyWebAppleTouchIconPng,
    icon192Png: BRAND_ASSET_PATHS.nightlyWebIcon192Png,
    icon512Png: BRAND_ASSET_PATHS.nightlyWebIcon512Png,
  },
  production: {
    faviconIco: BRAND_ASSET_PATHS.productionWebFaviconIco,
    favicon16Png: BRAND_ASSET_PATHS.productionWebFavicon16Png,
    favicon32Png: BRAND_ASSET_PATHS.productionWebFavicon32Png,
    appleTouchIconPng: BRAND_ASSET_PATHS.productionWebAppleTouchIconPng,
    icon192Png: BRAND_ASSET_PATHS.productionWebIcon192Png,
    icon512Png: BRAND_ASSET_PATHS.productionWebIcon512Png,
  },
  nexuscode: {
    faviconIco: "apps/web/public/favicon.ico",
    favicon16Png: "apps/web/public/favicon-16x16.png",
    favicon32Png: "apps/web/public/favicon-32x32.png",
    appleTouchIconPng: "apps/web/public/apple-touch-icon.png",
    icon192Png: "apps/web/public/icon-192x192.png",
    icon512Png: "apps/web/public/icon-512x512.png",
  },
} as const satisfies Record<WebAssetBrand, Record<keyof typeof WEB_ICON_TARGET_FILENAMES, string>>;

export function resolveWebIconOverrides(
  brand: WebAssetBrand,
  targetDirectory: string,
): ReadonlyArray<IconOverride> {
  const sourcePaths = WEB_ICON_SOURCE_PATHS_BY_BRAND[brand];
  return [
    {
      sourceRelativePath: sourcePaths.faviconIco,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.faviconIco}`,
    },
    {
      sourceRelativePath: sourcePaths.favicon16Png,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.favicon16Png}`,
    },
    {
      sourceRelativePath: sourcePaths.favicon32Png,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.favicon32Png}`,
    },
    {
      sourceRelativePath: sourcePaths.appleTouchIconPng,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.appleTouchIconPng}`,
    },
    {
      sourceRelativePath: sourcePaths.icon192Png,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.icon192Png}`,
    },
    {
      sourceRelativePath: sourcePaths.icon512Png,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.icon512Png}`,
    },
  ];
}

export const DEVELOPMENT_ICON_OVERRIDES = resolveWebIconOverrides("development", "dist/client");

export const DEVELOPMENT_PUBLIC_ICON_OVERRIDES = resolveWebIconOverrides(
  "development",
  "apps/web/public",
);
