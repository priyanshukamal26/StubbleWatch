import Link from "next/link";
import { ArrowRight, MapPin, ClipboardCheck, Shield } from "lucide-react";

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

const CONTRIBUTORS = [
  {
    name: "Priyanshu Kamal",
    role: "Developer",
    github: "https://github.com/priyanshukamal26",
    linkedin: "https://www.linkedin.com/in/priyanshukamal26",
  },
  // TODO: Replace demo contributor details with your partner's real profile URLs
  {
    name: "Aarav Mehta",
    role: "Co-Developer (Demo Profile)",
    github: "https://github.com/aarav-mehta-demo",
    linkedin: "https://www.linkedin.com/in/aarav-mehta-demo",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFA] text-slate-900 font-sans">
      {/* Header */}
      <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#1F7A74] text-white rounded-sm flex items-center justify-center font-bold text-xs tracking-tight">
              SW
            </div>
            <span className="font-bold tracking-tight text-base text-slate-900">
              StubbleWatch
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
              How It Works
            </a>
            <a href="#who-uses-it" className="hover:text-slate-900 transition-colors">
              Who Uses It
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-sm transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1F7A74] hover:bg-[#1A625D] rounded-sm transition-colors inline-flex items-center gap-1.5"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Section 1: Hero */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
            <div className="max-w-2xl space-y-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1F7A74]">
                Crop Residue Fire Monitoring
              </p>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
                Turning satellite fire alerts into clear district action.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Every harvest season, thousands of crop-burning fires appear across North India.
                Satellite feeds show where fires happen, but local teams still need a clear way to
                review hotspots, assign field visits, and track follow-up. StubbleWatch brings all
                of that into one straightforward workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1F7A74] hover:bg-[#1A625D] rounded-sm transition-colors inline-flex items-center gap-2"
                >
                  <span>Open Live Dashboard</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/login"
                  className="px-5 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 rounded-sm transition-colors"
                >
                  District Officer Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: How It Works */}
        <section id="how-it-works" className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1F7A74]">
              How It Works
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-2">
              From satellite alert to on-ground follow-up
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              Designed to keep daily monitoring calm, readable, and easy to act on without digging
              through raw spreadsheets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 p-6 rounded-sm space-y-3">
              <div className="w-9 h-9 rounded-sm bg-[#EEF9F8] text-[#1F7A74] flex items-center justify-center">
                <MapPin className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                1. Spot active areas
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Gathers public satellite fire alerts within India and groups them into clear map
                zones so high-activity regions stand out right away.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-sm space-y-3">
              <div className="w-9 h-9 rounded-sm bg-[#EEF9F8] text-[#1F7A74] flex items-center justify-center">
                <ClipboardCheck className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Review local details
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Search any town or click an area on the map to see recent fire activity and check
                whether the spot falls within your district.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-sm space-y-3">
              <div className="w-9 h-9 rounded-sm bg-[#EEF9F8] text-[#1F7A74] flex items-center justify-center">
                <Shield className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Assign and track
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Turn flagged hotspots into trackable incidents, assign them to local officers, and
                follow each case from review through resolution.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Who Uses It */}
        <section id="who-uses-it" className="bg-white border-t border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="max-w-xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1F7A74]">
                Who Uses It
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-2">
                Clear responsibilities for every team
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 bg-[#F8FAFA] p-6 rounded-sm space-y-2.5">
                <h3 className="text-base font-semibold text-slate-900">
                  District Officers
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Focus strictly on your assigned district. View nearby fire zones, coordinate field
                  inspections, and keep incident statuses up to date.
                </p>
              </div>

              <div className="border border-slate-200 bg-[#F8FAFA] p-6 rounded-sm space-y-2.5">
                <h3 className="text-base font-semibold text-slate-900">
                  Regional &amp; Central Coordinators
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Monitor activity across states, spot emerging clusters early during peak harvest
                  weeks, and oversee district response progress in one place.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-white border-t border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            <div className="space-y-2 max-w-sm">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-[#1F7A74] text-white rounded-sm flex items-center justify-center font-bold text-[10px]">
                  SW
                </div>
                <span className="font-bold text-sm text-slate-900">StubbleWatch</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Satellite-based crop burning monitoring and district incident tracking platform.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-slate-600">
                <Link href="/dashboard" className="hover:text-slate-900 transition-colors">
                  Dashboard
                </Link>
                <Link href="/reports" className="hover:text-slate-900 transition-colors">
                  District Reports
                </Link>
                <Link href="/report" className="hover:text-slate-900 transition-colors">
                  Verification View
                </Link>
                <Link href="/login" className="hover:text-slate-900 transition-colors">
                  Sign In
                </Link>
              </div>
            </div>

            {/* 2 Contributors with GitHub & LinkedIn */}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Built By
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {CONTRIBUTORS.map((person) => (
                  <div
                    key={person.name}
                    className="border border-slate-200 bg-[#F8FAFA] px-4 py-3 rounded-sm flex items-center justify-between gap-4 min-w-[220px]"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{person.name}</div>
                      <div className="text-xs text-slate-500">{person.role}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={person.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${person.name} GitHub`}
                        className="p-1.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-sm transition-colors"
                      >
                        <GitHubIcon />
                      </a>
                      <a
                        href={person.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${person.name} LinkedIn`}
                        className="p-1.5 text-slate-600 hover:text-[#1F7A74] bg-white border border-slate-200 hover:border-slate-300 rounded-sm transition-colors"
                      >
                        <LinkedInIcon />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>StubbleWatch</span>
            <span>Crop Residue Fire Surveillance &amp; District Coordination</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
