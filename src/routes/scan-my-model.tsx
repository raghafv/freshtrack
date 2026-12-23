import { createFileRoute } from "@tanstack/react-router";
import ScanWithModel from "@/components/ScanWithModel";

export const Route = createFileRoute("/scan-my-model")({
  component: ScanWithModel,
  head: () => ({
    meta: [
      { title: "FreshTrack Protected Preview" },
      {
        name: "description",
        content:
          "A protected FreshTrack preview page for authorized evaluators.",
      },
      { property: "og:title", content: "FreshTrack Protected Preview" },
      {
        property: "og:description",
        content:
          "A protected FreshTrack preview page for authorized evaluators.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://fresh-track.in/scan-my-model" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://fresh-track.in/scan-my-model" }],
  }),
});
