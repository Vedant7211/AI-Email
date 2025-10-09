import { KBarResults, useMatches } from "kbar";
import ResultItem from "./result-item";

export default function RenderResults() {
  const { results, rootActionId } = useMatches();

  // Debug: Log results to see if they're being generated
  console.log("KBar results:", results);
  console.log("KBar rootActionId:", rootActionId);

  return (
    <div className="max-h-96 overflow-y-auto">
      {results.length === 0 ? (
        <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
          No results found. Try typing a command like "inbox", "drafts", or "sent".
        </div>
      ) : (
        <KBarResults
          items={results}
          onRender={({ item, active }) =>
            typeof item === "string" ? (
              <div className="px-4 py-2 text-sm text-gray-600 uppercase opacity-50 dark:text-gray-400">
                {item}
              </div>
            ) : (
              <ResultItem
                action={item}
                active={active}
                currentRootActionId={rootActionId ?? ""}
              />
            )
          }
        />
      )}
    </div>
  );
}
