import { describe, expect, it } from "vite-plus/test";

import {
  clerkFrontendApiHostnameFromPublishableKey,
  clerkFrontendApiUrlFromPublishableKey,
} from "./relayAuth.ts";

const clerkPublishableKey = (hostname: string): string => `pk_test_${btoa(`${hostname}$`)}`;

describe("Clerk relay auth", () => {
  it("derives a custom Frontend API hostname from a Clerk publishable key", () => {
    expect(clerkFrontendApiHostnameFromPublishableKey(clerkPublishableKey("clerk.nexuscode.dev"))).toBe(
      "clerk.nexuscode.dev",
    );
    expect(clerkFrontendApiUrlFromPublishableKey(clerkPublishableKey("clerk.nexuscode.dev"))).toBe(
      "https://clerk.nexuscode.dev",
    );
  });
});
