export const GITHUB_REPO = "Potrix578/nexuscode";
export const GITHUB_REPOSITORY_URL = `https://github.com/${GITHUB_REPO}`;
export const CURRENT_VERSION = "0.1.21";
export const WINDOWS_INSTALLER_NAME = `NexusCode-${CURRENT_VERSION}-x64.exe`;
export const WINDOWS_INSTALLER_SIZE = "233 MB";

/**
 * Direct download URL for the current GitHub Release Windows installer.
 * Avoids GitHub API rate limits and works immediately on static hosting.
 */
export const DIRECT_WINDOWS_DOWNLOAD_URL = `https://github.com/${GITHUB_REPO}/releases/download/v${CURRENT_VERSION}/${WINDOWS_INSTALLER_NAME}`;
