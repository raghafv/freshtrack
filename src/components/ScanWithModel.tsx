import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  Check,
  RotateCcw,
  Cpu,
  Layers3,
  ShieldCheck,
  ChartNoAxesCombined,
  ScanLine,
  ExternalLink,
  Lock,
  ChevronDown,
  Leaf,
} from "lucide-react";
import { toast } from "sonner";
import { ScanCamera } from "@/components/scan-camera";
import { ScanConfirmDialog } from "@/components/scan-confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/layout";
import { useAuth } from "@/lib/auth";
import { isEvaluatorUser, useEvaluatorAccess } from "@/lib/evaluator";
import { evaluatorModelAccess } from "@/lib/evaluator.functions";
import { EvaluatorUnlock } from "@/components/evaluator-unlock";
import { useRecordScan, uploadPantryImage } from "@/lib/data";
import { buildCandidate, type ScanCandidate } from "@/lib/scan";

declare global {
  interface Window {
    tf: any;
  }
}

const TFJS_CDN = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load TensorFlow.js"));
    document.head.appendChild(script);
  });
}

let modelPromise: Promise<any> | null = null;
async function importModelKey(modelKey: string) {
  const rawKey = Uint8Array.from(atob(modelKey), (character) => character.charCodeAt(0));
  return crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["decrypt"]);
}

async function decryptProtectedAsset(path: string, key: CryptoKey) {
  const assetPath = path.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`/${assetPath}.enc`);
  if (!response.ok) throw new Error("Protected model asset unavailable");

  const encrypted = new Uint8Array(await response.arrayBuffer());
  if (encrypted.length < 28) throw new Error("Protected model asset is invalid");
  const iv = encrypted.slice(0, 12);
  const ciphertext = encrypted.slice(12);
  return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext));
}

async function loadEncryptedModel(modelKey: string) {
  const key = await importModelKey(modelKey);
  const modelBytes = await decryptProtectedAsset("tfjs_model/model.json", key);
  const modelJson = JSON.parse(new TextDecoder().decode(modelBytes)) as {
    modelTopology: unknown;
    weightsManifest: Array<{ paths: string[]; weights: unknown[] }>;
  };
  const groups = modelJson.weightsManifest;
  if (!Array.isArray(groups) || groups.length === 0) {
    throw new Error("Protected model metadata is invalid");
  }

  const weightSpecs = groups.flatMap((group) => group.weights);
  const weightParts = await Promise.all(
    groups.flatMap((group) => group.paths.map((path) => decryptProtectedAsset(`tfjs_model/${path}`, key))),
  );
  const byteLength = weightParts.reduce((total, part) => total + part.byteLength, 0);
  const weightData = new Uint8Array(byteLength);
  let offset = 0;
  for (const part of weightParts) {
    weightData.set(part, offset);
    offset += part.byteLength;
  }

  return window.tf.loadLayersModel({
    load: async () => ({
      modelTopology: modelJson.modelTopology,
      weightSpecs,
      weightData: weightData.buffer,
    }),
  });
}

async function getModel(modelKey: string) {
  await loadScript(TFJS_CDN);
  if (!modelPromise) {
    modelPromise = loadEncryptedModel(modelKey).catch((error) => {
      modelPromise = null;
      throw error;
    });
  }
  return modelPromise;
}

let classNamesPromise: Promise<string[]> | null = null;
async function getClassNames(modelKey: string) {
  if (!classNamesPromise) {
    classNamesPromise = importModelKey(modelKey)
      .then((key) => decryptProtectedAsset("class_names.json", key))
      .then((bytes) => JSON.parse(new TextDecoder().decode(bytes)) as string[]);
  }
  return classNamesPromise;
}

interface Prediction {
  /** Produce name, e.g. "Banana". */
  name: string;
  /** True when the model classified it as healthy rather than rotten. */
  healthy: boolean;
  /** 0-1 model confidence. */
  confidence: number;
}

/** Turns "Banana__Rotten" into a name plus a condition flag. */
function parseLabel(raw: string, labelAliases: Record<string, string>): { name: string; healthy: boolean } {
  const [namePart, conditionPart] = raw.split("__");
  const rawName = (namePart ?? raw).replace(/_/g, " ").trim();
  const capitalised = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  return {
    name: labelAliases[capitalised] ?? capitalised,
    healthy: (conditionPart ?? "healthy").toLowerCase() !== "rotten",
  };
}

export default function ScanWithModel() {
  const { user } = useAuth();
  const { modelKey, setModelKey, showcase, setShowcase } = useEvaluatorAccess();
  const navigate = useNavigate();
  const recordScan = useRecordScan();
  const requestEvaluatorModelAccess = useServerFn(evaluatorModelAccess);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Prediction | null>(null);
  const [confirming, setConfirming] = useState<ScanCandidate | null>(null);
  const lastBlob = useRef<Blob | null>(null);
  const warmedUp = useRef(false);
  const [showProduce, setShowProduce] = useState(false);

  // Evaluator gate: null while auth is still loading, true when the visitor may
  // see the showcase, false when the passcode screen should show instead.
  const [evaluator, setEvaluator] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    if (modelKey && showcase) {
      setEvaluator(true);
      return () => {
        active = false;
      };
    }
    if (!isEvaluatorUser(user?.email)) {
      setEvaluator(false);
      return () => {
        active = false;
      };
    }

    setEvaluator(null);
    void requestEvaluatorModelAccess({ data: undefined })
      .then((access) => {
        if (!active) return;
        if (!access.ok) {
          setEvaluator(false);
          return;
        }
        setModelKey(access.modelKey);
        setShowcase(access.showcase);
        setEvaluator(true);
      })
      .catch(() => {
        if (active) {
          setEvaluator(false);
        }
      });

    return () => {
      active = false;
    };
  }, [modelKey, requestEvaluatorModelAccess, setModelKey, setShowcase, showcase, user?.email]);

  useEffect(() => {
    if (warmedUp.current || evaluator !== true || !modelKey) return;
    warmedUp.current = true;
    getModel(modelKey).catch(() => {
      warmedUp.current = false;
      toast.error("Couldn't load the freshness model. Check your connection and try again.");
    });
    getClassNames(modelKey).catch(() => {
      toast.error("Couldn't load class labels.");
    });
  }, [evaluator, modelKey]);

  if (evaluator === null) {
    return (
      <PageContainer>
        <div className="mx-auto w-full max-w-3xl py-24 text-center text-sm text-muted-foreground">
          Loading…
        </div>
      </PageContainer>
    );
  }

  if (evaluator === false) {
    return (
      <PageContainer>
        <div className="mx-auto w-full max-w-md py-20">
          <div className="surface-card p-6 text-center">
            <h1 className="text-lg font-semibold">Locked</h1>
            <p className="mt-2 mb-4 text-sm text-muted-foreground">
              This page is for evaluators only. Enter your evaluator code to continue.
            </p>
            <EvaluatorUnlock
              onUnlocked={(key) => {
                setModelKey(key);
                setEvaluator(true);
              }}
            />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (!modelKey || !showcase) {
    return (
      <PageContainer>
        <div className="mx-auto w-full max-w-3xl py-24 text-center text-sm text-muted-foreground">
          Loading evaluator details…
        </div>
      </PageContainer>
    );
  }

  const authorizedModelKey = modelKey;
  const content = showcase;


  async function handleCapture(blob: Blob) {
    if (!modelKey || !showcase) {
      toast.error("Unlock evaluator access before using the model.");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const model = await getModel(modelKey);
      const classNames = await getClassNames(modelKey);
      const tf = window.tf;

      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 160;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas not available");
      ctx.drawImage(bitmap, 0, 0, 160, 160);

      const prediction = tf.tidy(() => {
        let input = tf.browser.fromPixels(canvas, 3).toFloat();
        input = input.div(127.5).sub(1);
        input = input.expandDims(0);
        return model.predict(input);
      });

      const scores: Float32Array = await prediction.data();
      prediction.dispose();

      let bestIdx = 0;
      let bestScore = -Infinity;
      for (let i = 0; i < scores.length; i++) {
        if (scores[i] > bestScore) {
          bestScore = scores[i];
          bestIdx = i;
        }
      }

      const { name, healthy } = parseLabel(classNames[bestIdx] ?? "Unknown", showcase.labelAliases);
      lastBlob.current = blob;
      setResult({ name, healthy, confidence: bestScore });
    } catch (err) {
      console.error(err);
      toast.error("Couldn't analyse that photo. Try again.");
    } finally {
      setBusy(false);
    }
  }

  /** Hands the prediction to the normal FreshTrack add-to-pantry flow. */
  async function addToPantry() {
    if (!result) return;
    if (!user) {
      toast.info("Sign in to save items to your pantry.");
      navigate({ to: "/" });
      return;
    }
    setBusy(true);
    let imageUrl: string | null = null;
    try {
      if (user && lastBlob.current) {
        try {
          imageUrl = await uploadPantryImage(user.id, lastBlob.current, "jpg");
        } catch {
          /* photo storage is best-effort */
        }
      }
      setConfirming({
        ...buildCandidate({
          name: result.name,
          confidence: result.confidence,
          // Rotten produce should expire much sooner than a fresh one.
          freshness: result.healthy ? 0.9 : 0.15,
          image_url: imageUrl,
          source: "camera",
          note: result.healthy ? null : "Use it right away or discard it.",
        }),
        fromModel: true,
      });
    } finally {
      setBusy(false);
    }
  }

  

  return (
    <PageContainer>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 pb-10">
        <header className="border-b border-border pb-6">
          <div className="mb-4 flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={() => {
                if (window.history.length > 1) window.history.back();
                else navigate({ to: "/" });
              }}
              aria-label="Back"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </div>
          <div className="pl-1">
            <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">{content.title}</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">{content.intro}</p>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
            {content.stats.map((stat) => {
              const Icon = STAT_ICONS[stat.icon];
              const label = stat.icon === "produce"
                ? (showProduce ? stat.expandedLabel : stat.collapsedLabel) ?? stat.label
                : stat.label;
              const card = <ProjectStat icon={Icon} value={stat.value} label={label} />;
              return stat.icon === "produce" ? (
                <button
                  key={stat.icon}
                  type="button"
                  onClick={() => setShowProduce((value) => !value)}
                  aria-expanded={showProduce}
                  className="press text-left"
                >
                  {card}
                </button>
              ) : <div key={stat.icon}>{card}</div>;
            })}
          </div>
          {showProduce && (
            <div className="mt-3">
              <ProduceExplorer produceTypes={content.produceTypes} />
            </div>
          )}
        </header>

        <section aria-labelledby="try-model-heading" className="flex flex-col gap-4">
          <SectionHeading
            icon={ScanLine}
            eyebrow={content.tryModel.eyebrow}
            title={content.tryModel.title}
            description={content.tryModel.description}
          />
          <div className="surface-card flex flex-col gap-4 p-4 sm:p-5">
            <ScanCamera
              mode="photo"
              busy={busy}
              busyLabel={content.tryModel.busyLabel}
              hint={content.tryModel.hint}
              captureLabel={content.tryModel.captureLabel}
              onCapture={handleCapture}
              onPickFile={handleCapture}
            />

            {result && (
              <div className="border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {content.prediction.label}
                </p>
                <p className="mt-1 text-xl font-semibold capitalize">{result.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Looks {result.healthy ? content.prediction.healthy : content.prediction.rotten} · Model score:{" "}
                  {(result.confidence * 100).toFixed(1)}%
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button className="flex-1" onClick={addToPantry} disabled={busy}>
                    <Check className="mr-2 h-4 w-4" />
                    Add to pantry
                  </Button>
                  <Button variant="outline" onClick={() => setResult(null)} disabled={busy}>
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Try another photo
                  </Button>
                </div>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  {content.prediction.disclaimer}
                </p>
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="classes-heading" className="flex flex-col gap-4">
          <SectionHeading
            icon={Leaf}
            eyebrow={content.dataset.eyebrow}
            title={content.dataset.title}
            description={content.dataset.description}
          />
          <ProduceExplorer produceTypes={content.produceTypes} />
          <div className="surface-card p-4 text-[12.5px] leading-6 text-muted-foreground">
            <p className="mb-2 font-semibold text-foreground">{content.dataset.notesTitle}</p>
            <ul className="list-disc space-y-1.5 pl-4">
              {content.dataset.notes.map((note) => <li key={note}>{note}</li>)}
            </ul>
          </div>
        </section>

        <section aria-labelledby="how-it-works-heading" className="flex flex-col gap-4">
          <SectionHeading
            icon={Cpu}
            eyebrow={content.pipeline.eyebrow}
            title={content.pipeline.title}
            description={content.pipeline.description}
          />
          <ol className="grid gap-3 sm:grid-cols-3">
            {content.pipeline.steps.map((step, index) => (
              <ProcessStep
                key={step.title}
                number={String(index + 1).padStart(2, "0")}
                title={step.title}
                text={step.text}
              />
            ))}
          </ol>
          <p className="text-sm leading-6 text-muted-foreground">{content.pipeline.note}</p>
        </section>

        <section aria-labelledby="training-results-heading" className="flex flex-col gap-4">
          <SectionHeading
            icon={ChartNoAxesCombined}
            eyebrow={content.training.eyebrow}
            title={content.training.title}
            description={content.training.description}
          />
          <ChartFigure
            assetPath={content.training.chart.assetPath}
            modelKey={authorizedModelKey}
            alt={content.training.chart.alt}
            caption={content.training.chart.caption}
            linkLabel={content.training.chart.linkLabel}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {content.training.explanations.map((item) => <ExplainBlock key={item.title} title={item.title} text={item.text} />)}
          </div>
          <p className="text-xs leading-5 text-muted-foreground">{content.training.note}</p>
        </section>

        <section aria-labelledby="confusion-heading" className="flex flex-col gap-4">
          <SectionHeading
            icon={ChartNoAxesCombined}
            eyebrow={content.confusion.eyebrow}
            title={content.confusion.title}
            description={content.confusion.description}
          />
          <ChartFigure
            assetPath={content.confusion.chart.assetPath}
            modelKey={authorizedModelKey}
            alt={content.confusion.chart.alt}
            caption={content.confusion.chart.caption}
            linkLabel={content.confusion.chart.linkLabel}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {content.confusion.explanations.map((item) => <ExplainBlock key={item.title} title={item.title} text={item.text} />)}
          </div>
          <p className="text-xs leading-5 text-muted-foreground">{content.confusion.note}</p>
        </section>

        <footer className="border-t border-border pt-5 text-sm leading-6 text-muted-foreground">
          <p className="font-semibold text-foreground">{content.footer.title}</p>
          <p className="mt-1">{content.footer.text}</p>
          <ProtectedDocumentLink
            modelKey={authorizedModelKey}
            assetPath={content.footer.documentAsset}
            label={content.footer.documentLabel}
          />
        </footer>
      </div>

      <ScanConfirmDialog
        candidate={confirming}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        onSaved={() => {
          setResult(null);
          lastBlob.current = null;
          void recordScan.mutateAsync({ method: "camera", items_added: 1 });
        }}
      />
    </PageContainer>
  );
}

function ProjectStat({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Cpu;
  value: string;
  label: string;
}) {
  return (
    <div className="bg-background p-3 sm:p-4">
      <Icon className="mb-2 h-4 w-4 text-primary" aria-hidden="true" />
      <p className="text-lg font-semibold leading-tight">{value}</p>
      <p className="mt-1 text-xs leading-4 text-muted-foreground">{label}</p>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  eyebrow,
  title,
  description,
}: {
  icon: typeof Cpu;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary">
        <Icon className="h-4 w-4" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 className="text-2xl font-bold leading-tight">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

function ProcessStep({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <li className="border-l-2 border-primary/40 pl-4 py-1">
      <p className="text-xs font-semibold text-primary">{number}</p>
      <h3 className="mt-1 text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-sm leading-5 text-muted-foreground">{text}</p>
    </li>
  );
}

function ChartFigure({
  assetPath,
  modelKey,
  alt,
  caption,
  linkLabel,
}: {
  assetPath: string;
  modelKey: string;
  alt: string;
  caption: string;
  linkLabel: string;
}) {
  const src = useProtectedAssetUrl(assetPath, modelKey, "image/png");
  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-card">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 text-sm font-semibold">
        <span>{caption}</span>
        {src ? (
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {linkLabel}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : null}
      </figcaption>
      <div className="bg-background p-2 sm:p-4">
        {src ? (
          <img src={src} alt={alt} loading="lazy" className="mx-auto h-auto w-full" />
        ) : (
          <div className="aspect-[3/2] animate-pulse rounded-md bg-muted" aria-hidden="true" />
        )}
      </div>
    </figure>
  );
}

function useProtectedAssetUrl(path: string, modelKey: string, contentType: string) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    void importModelKey(modelKey)
      .then((key) => decryptProtectedAsset(path, key))
      .then((bytes) => {
        if (!active) return;
        const buffer = new ArrayBuffer(bytes.byteLength);
        new Uint8Array(buffer).set(bytes);
        objectUrl = URL.createObjectURL(new Blob([buffer], { type: contentType }));
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setUrl(null);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path, modelKey, contentType]);

  return url;
}

function ProtectedDocumentLink({ modelKey, assetPath, label }: { modelKey: string; assetPath: string; label: string }) {
  const src = useProtectedAssetUrl(assetPath, modelKey, "application/pdf");
  if (!src) return null;
  return (
    <a
      href={src}
      target="_blank"
      rel="noreferrer"
      className="mt-3 inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
    >
      {label}
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

function ExplainBlock({ text, title }: { text: string; title: string }) {
  return (
    <div className="border-t border-border pt-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
    </div>
  );
}

/** Tap a produce to see the two classes the model learned for it. */
const STAT_ICONS = { produce: ScanLine, classes: Layers3, input: Cpu, prediction: ShieldCheck } as const;

function ProduceExplorer({ produceTypes }: { produceTypes: string[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="surface-card p-4">
      <div className="flex flex-wrap gap-2">
        {produceTypes.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setOpen(open === p ? null : p)}
            aria-expanded={open === p}
            className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
              open === p ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground"
            }`}
          >
            {p}
          </button>
        ))}
      </div>
      {open && (
        <div className="mt-3 flex gap-2 text-sm">
          <span className="rounded-md bg-secondary px-3 py-1 text-secondary-foreground">{open} - Healthy</span>
          <span className="rounded-md bg-muted px-3 py-1 text-muted-foreground">{open} - Rotten</span>
        </div>
      )}
    </div>
  );
}
