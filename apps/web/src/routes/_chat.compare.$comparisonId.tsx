import { readComparisonSearch } from "@nexuscode/client-runtime/comparisons";
import { createFileRoute } from "@tanstack/react-router";

import { ComparePage } from "../components/compare/ComparePage";

export const Route = createFileRoute("/_chat/compare/$comparisonId")({
  validateSearch: readComparisonSearch,
  component: function CompareRoute() {
    const { comparisonId } = Route.useParams();
    return <ComparePage comparisonId={comparisonId} membership={Route.useSearch()} />;
  },
});
