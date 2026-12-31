import type { PullRequestChangeBreakdown } from "@nexuscode/contracts/pullRequest";
import { summarizeChangedFiles } from "@nexuscode/shared/changedFileKind";
import type { ProviderFileStats } from "@nexuscode/source-control-core/server/PullRequestProvider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
