import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowRight, CalendarClock, Check, ChefHat, Clock, Plus, ScanLine, Search } from "lucide-react";
import { foodImage } from "@/lib/food-image";

type MockupKind = "scan" | "pantry" | "recipe";

const STEPS: { step: string; title: string; body: string; mockup: MockupKind }[] = [
  {
    step: "01",
    title: "Scan what you bought",
    body: "Camera, barcode or a photo of the bill. FreshTrack reads the items, brands and dates for you.",
    mockup: "scan",
  },
  {
    step: "02",
    title: "Your pantry organises itself",
    body: "Everything lands in the right category and storage with a live expiry countdown attached.",
    mockup: "pantry",
  },
  {
    step: "03",
    title: "Cook first, waste never",
    body: "Each evening you get one recipe built from what needs using, plus a shopping list that writes itself.",
    mockup: "recipe",
  },
];

export function LandingHowItWorks() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });

  return (
    <section id="how-it-works" ref={ref} className="bg-secondary/40 py-28 lg:py-36">
      <div className="mx-auto max-w-6xl px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="mb-20 text-center"
        >
          <span className="mb-4 block text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            How it works
          </span>
          <h2 className="text-3xl font-bold tracking-[-0.03em] md:text-4xl">
            Three taps from chaos to calm
          </h2>
        </motion.div>

        <div className="space-y-16 lg:space-y-24">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: i * 0.12 }}
              className={`grid items-center gap-10 lg:grid-cols-2 ${i % 2 ? "lg:[direction:rtl]" : ""}`}
            >
              <div className="lg:[direction:ltr]">
                <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-primary">
                  Step {s.step}
                </span>
                <h3 className="mt-3 text-2xl font-bold tracking-[-0.03em] md:text-3xl">
                  {s.title}
                </h3>
                <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </div>
              <div className="lg:[direction:ltr]">
                <ProductMockup kind={s.mockup} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductMockup({ kind }: { kind: MockupKind }) {
  const title = kind === "scan" ? "Add to pantry" : kind === "pantry" ? "My pantry" : "Cookbook";

  return (
    <div
      role="img"
      aria-label={`FreshTrack app preview: ${title}`}
      className="mx-auto flex aspect-[4/3] min-h-[260px] w-full max-w-[500px] flex-col overflow-hidden rounded-[1.5rem] border border-border/70 bg-card p-4 shadow-lift sm:p-5"
    >
      <div aria-hidden="true" className="flex h-full min-h-0 flex-col">
        <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              {kind === "scan" ? <ScanLine className="h-4 w-4" /> : kind === "pantry" ? <Search className="h-4 w-4" /> : <ChefHat className="h-4 w-4" />}
            </span>
            <span className="text-[13px] font-semibold">FreshTrack</span>
          </div>
          <span className="text-[10px] text-muted-foreground">9:41</span>
        </div>

        {kind === "scan" ? <ScanMockup /> : kind === "pantry" ? <PantryMockup /> : <RecipeMockup />}
      </div>
    </div>
  );
}

function ScanMockup() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold">Scan groceries</p>
          <p className="text-[11px] text-muted-foreground">Point at fresh produce</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[10px] font-medium text-primary">
          <ScanLine className="h-3 w-3" /> Camera
        </span>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center gap-3 overflow-hidden rounded-xl bg-muted/50 p-3">
        <img src={foodImage("tomato", "Vegetables")} alt="" className="h-full max-h-32 w-[38%] rounded-lg object-cover" />
        <img src={foodImage("spinach", "Vegetables")} alt="" className="h-full max-h-32 w-[38%] rounded-lg object-cover" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1 text-[10px] font-medium text-foreground shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-success" /> Live scan
        </span>
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-card/95 px-3 py-2">
          <div>
            <p className="text-[11px] font-semibold">2 foods identified</p>
            <p className="text-[10px] text-muted-foreground">Tomato · Spinach</p>
          </div>
          <Check className="h-4 w-4 shrink-0 text-success" />
        </div>
      </div>
    </div>
  );
}

function PantryMockup() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold">My pantry</p>
          <p className="text-[11px] text-muted-foreground">11 items · sorted by expiry</p>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Plus className="h-4 w-4" />
        </span>
      </div>
      <div className="mb-2 flex items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2 text-[10px] text-muted-foreground">
        <Search className="h-3 w-3" /> Search pantry
      </div>
      <div className="flex flex-1 flex-col justify-between gap-1">
        <PantryPreviewRow name="Milk" category="Dairy" detail="Use today" state="Today" />
        <PantryPreviewRow name="Spinach" category="Vegetables" detail="Fridge · 1 bunch" state="1 day" />
        <PantryPreviewRow name="Eggs" category="Dairy" detail="Fridge · 6 pcs" state="4 days" />
      </div>
    </div>
  );
}

function PantryPreviewRow({
  name,
  category,
  detail,
  state,
}: {
  name: string;
  category: string;
  detail: string;
  state: string;
}) {
  return (
    <div className="flex items-center gap-2.5 border-b border-border/50 py-1.5 last:border-0">
      <img src={foodImage(name, category)} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold">{name}</p>
        <p className="truncate text-[9.5px] text-muted-foreground">{detail}</p>
      </div>
      <span className="shrink-0 rounded-full bg-warning/15 px-2 py-1 text-[9px] font-medium text-warning">
        {state}
      </span>
    </div>
  );
}

function RecipeMockup() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold">Palak paneer</p>
          <p className="text-[11px] text-muted-foreground">Matched to your pantry</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
          <Clock className="h-3 w-3" /> 35 min
        </span>
      </div>
      <div className="flex min-h-0 flex-1 gap-3 rounded-xl bg-muted/40 p-3">
        <div className="grid w-[34%] shrink-0 grid-cols-2 gap-1.5 overflow-hidden rounded-lg">
          <img src={foodImage("spinach", "Vegetables")} alt="" className="h-full min-h-0 w-full object-cover" />
          <img src={foodImage("paneer", "Dairy")} alt="" className="h-full min-h-0 w-full object-cover" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <p className="text-[10px] font-medium text-success">Uses 4 pantry items</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">Spinach, paneer, tomato and spices are ready to go.</p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" /> 8 clear cooking steps
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-lg border border-border/60 px-3 py-2">
        <span className="text-[10px] font-medium">Start cooking</span>
        <ArrowRight className="h-3.5 w-3.5 text-primary" />
      </div>
    </div>
  );
}
