import Link from "next/link";
import {
  ArrowRight,
  MapPin,
  ClipboardCheck,
  Shield,
  Flame,
  BarChart3,
  History,
} from "lucide-react";

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-current">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-current">
      <path d="M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

const HIGHLIGHTS = [
  { label: "VIIRS & MODIS", detail: "Unified satellite feeds" },
  { label: "563 Sectors", detail: "Survey of India grid" },
  { label: "3-Stage Audit", detail: "Pending → Review → Resolved" },
];

const CAPABILITIES = [
  {
    icon: Flame,
    title: "Interactive Map",
    description: "Live thermal hotspots across 563 India grid sectors.",
  },
  {
    icon: ClipboardCheck,
    title: "Incident Workflow",
    description: "Store, assign, and transition cases to resolution.",
  },
  {
    icon: BarChart3,
    title: "Master Ledger",
    description: "District fire counts, peak FRP, and resolution rates.",
  },
  {
    icon: History,
    title: "Audit History",
    description: "Chronological officer and admin logs per sector.",
  },
];

const STEPS = [
  {
    icon: MapPin,
    title: "Spot Hotspots",
    description: "View NASA FIRMS detections ranked by sector severity.",
  },
  {
    icon: ClipboardCheck,
    title: "Inspect & Dispatch",
    description: "Click any sector or search a location to log an incident.",
  },
  {
    icon: Shield,
    title: "Review & Resolve",
    description: "District authorities verify field action and close cases.",
  },
];

const CONTRIBUTORS = [
  {
    name: "Priyanshu Kamal",
    role: "Co-Developer",
    github: "https://github.com/priyanshukamal26",
    linkedin: "https://www.linkedin.com/in/priyanshukamal26",
  },
  {
    name: "Kulvinder",
    role: "Co-Developer",
    github: "https://github.com/Kulvinder377",
    linkedin: "https://www.linkedin.com/in/kulvinder34/",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#141413] font-sans selection:bg-[#141413] selection:text-[#FAF9F5]">
      {/* Minimalist Editorial Header */}
      <header className="w-full bg-[#FAF9F5]/95 backdrop-blur-xs border-b border-[#E2DFD5] sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-7 h-7 bg-[#141413] text-[#FAF9F5] rounded-xs flex items-center justify-center font-bold text-[11px] tracking-tight">
              SW
            </span>
            <span className="font-bold tracking-tight text-base text-[#141413]">
              StubbleWatch
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-7 text-xs uppercase tracking-[0.12em] text-[#5E5D59]">
            <a href="#capabilities" className="hover:text-[#141413] transition-colors">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-[#141413] transition-colors">
              Workflow
            </a>
            <Link href="/reports" className="hover:text-[#141413] transition-colors">
              Reports
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-3.5 py-2 text-xs font-medium text-[#141413] hover:text-[#D97757] transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2 text-xs font-medium text-[#FAF9F5] bg-[#141413] hover:bg-[#2A2A27] rounded-md transition-colors inline-flex items-center gap-1.5"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Band 1: Warm Ivory Editorial Hero with Subtle Notebook Grid */}
        <section className="relative overflow-hidden bg-[#FAF9F5] border-b border-[#E2DFD5]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e6e3d8_1px,transparent_1px),linear-gradient(to_bottom,#e6e3d8_1px,transparent_1px)] bg-[size:32px_32px] opacity-55 [mask-image:radial-gradient(ellipse_85%_75%_at_50%_40%,#000_55%,transparent_100%)]"
          />

          <div className="relative max-w-4xl mx-auto px-5 sm:px-8 py-20 sm:py-28 text-center space-y-7">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#DEDCD1] bg-[#F0EEE6] text-[#5E5D59] text-[11px] uppercase tracking-[0.14em]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D97757]" />
              <span>Satellite-Based Stubble Burning Detection</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-normal tracking-[-0.025em] text-[#141413] leading-[1.08]">
              Track crop burning. Coordinate district action.
            </h1>

            <p className="text-base sm:text-lg text-[#5E5D59] max-w-xl mx-auto leading-relaxed">
              Interactive satellite hotspot map and incident tracking for district authorities.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/dashboard"
                className="px-6 py-3 text-sm font-medium text-[#FAF9F5] bg-[#141413] hover:bg-[#2A2A27] rounded-md transition-colors inline-flex items-center gap-2"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Link>
              <Link
                href="/login"
                className="px-6 py-3 text-sm font-medium text-[#141413] bg-white border border-[#DEDCD1] hover:border-[#141413] rounded-md transition-colors"
              >
                Sign In
              </Link>
            </div>

            {/* Hairline-divided 3-column spec strip */}
            <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 border-t border-[#E2DFD5] max-w-2xl mx-auto gap-6 sm:gap-0 sm:divide-x sm:divide-[#E2DFD5]">
              {HIGHLIGHTS.map((item) => (
                <div key={item.label} className="px-4">
                  <div className="text-sm font-bold text-[#141413]">{item.label}</div>
                  <div className="text-xs text-[#87867F] mt-0.5">{item.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Band 2: Stark Charcoal Contrast Band — Core Capabilities */}
        <section id="capabilities" className="bg-[#141413] text-[#FAF9F5]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-6 border-b border-white/15">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#D97757]">
                  Core Capabilities
                </p>
                <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.02em] text-[#FAF9F5] mt-2">
                  Everything needed for field oversight
                </h2>
              </div>
              <Link
                href="/reports"
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-[#FAF9F5]/80 hover:text-[#D97757] transition-colors"
              >
                <span>View Master Ledger</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="border border-white/15 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/30 p-6 rounded-md space-y-3 transition-all"
                  >
                    <div className="w-8 h-8 rounded-xs bg-[#D97757]/15 text-[#D97757] flex items-center justify-center">
                      <Icon className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <h3 className="text-base font-bold text-[#FAF9F5]">{cap.title}</h3>
                    <p className="text-xs text-[#B0AEA5] leading-relaxed">{cap.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Band 3: Warm Oat Editorial Band — How It Works */}
        <section id="how-it-works" className="bg-[#F0EEE6] border-b border-[#E2DFD5]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
            <div className="mb-10">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#D97757]">
                Workflow
              </p>
              <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.02em] text-[#141413] mt-2">
                From satellite detection to resolved case
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="border border-[#DEDCD1] bg-[#FAF9F5] hover:border-[#141413]/40 p-6 rounded-md space-y-3 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xs bg-[#F0EEE6] text-[#141413] flex items-center justify-center">
                        <Icon className="w-4 h-4" strokeWidth={1.75} />
                      </div>
                      <span className="text-xs tracking-[0.12em] text-[#87867F]">
                        0{idx + 1}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#141413]">{step.title}</h3>
                    <p className="text-xs text-[#5E5D59] leading-relaxed">{step.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Editorial Footer */}
      <footer className="w-full bg-[#FAF9F5]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            <div className="space-y-3 max-w-sm">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 bg-[#141413] text-[#FAF9F5] rounded-xs flex items-center justify-center font-bold text-[10px]">
                  SW
                </span>
                <span className="font-bold text-sm text-[#141413]">StubbleWatch</span>
              </div>
              <p className="text-xs text-[#5E5D59] leading-relaxed">
                Satellite-based stubble burning detection and district incident tracking.
              </p>
              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-[#5E5D59]">
                <Link href="/dashboard" className="hover:text-[#141413] transition-colors">
                  Dashboard
                </Link>
                <Link href="/reports" className="hover:text-[#141413] transition-colors">
                  Reports
                </Link>
                <Link href="/login" className="hover:text-[#141413] transition-colors">
                  Sign In
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#87867F]">
                Built By
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {CONTRIBUTORS.map((person) => (
                  <div
                    key={person.name}
                    className="border border-[#DEDCD1] bg-[#F0EEE6]/60 px-4 py-3 rounded-md flex items-center justify-between gap-4 min-w-[220px]"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#141413]">{person.name}</div>
                      <div className="text-xs text-[#5E5D59]">{person.role}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={person.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${person.name} GitHub`}
                        className="p-1.5 text-[#5E5D59] hover:text-[#141413] bg-[#FAF9F5] border border-[#DEDCD1] hover:border-[#141413]/40 rounded-xs transition-colors"
                      >
                        <GitHubIcon />
                      </a>
                      <a
                        href={person.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${person.name} LinkedIn`}
                        className="p-1.5 text-[#5E5D59] hover:text-[#D97757] bg-[#FAF9F5] border border-[#DEDCD1] hover:border-[#141413]/40 rounded-xs transition-colors"
                      >
                        <LinkedInIcon />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#E2DFD5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#87867F]">
            <span>StubbleWatch</span>
            <span>Satellite-Based Stubble Burning Detection Dashboard</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
