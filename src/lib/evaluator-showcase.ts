export interface EvaluatorShowcaseContent {
  title: string;
  intro: string;
  stats: Array<{
    icon: "produce" | "classes" | "input" | "prediction";
    value: string;
    label: string;
    expandedLabel?: string;
    collapsedLabel?: string;
  }>;
  produceTypes: string[];
  labelAliases: Record<string, string>;
  tryModel: { eyebrow: string; title: string; description: string; busyLabel: string; hint: string; captureLabel: string };
  prediction: { label: string; healthy: string; rotten: string; disclaimer: string };
  dataset: { eyebrow: string; title: string; description: string; notesTitle: string; notes: string[] };
  pipeline: { eyebrow: string; title: string; description: string; steps: Array<{ title: string; text: string }>; note: string };
  training: {
    eyebrow: string;
    title: string;
    description: string;
    chart: { assetPath: string; alt: string; caption: string; linkLabel: string };
    explanations: Array<{ title: string; text: string }>;
    note: string;
  };
  confusion: {
    eyebrow: string;
    title: string;
    description: string;
    chart: { assetPath: string; alt: string; caption: string; linkLabel: string };
    explanations: Array<{ title: string; text: string }>;
    note: string;
  };
  footer: { title: string; text: string; documentAsset: string; documentLabel: string };
}