import { useEffect, useState } from "react";
import { BrowsePage } from "./pages/BrowsePage";
import { CalculatorPage } from "./pages/CalculatorPage";
import { FindPage } from "./pages/FindPage";
import { HostsPage } from "./pages/HostsPage";
import { ProspectorPage } from "./pages/ProspectorPage";

export type Route = "find" | "browse" | "calculator" | "hosts" | "prospector";

const ROUTES: { id: Route; label: string }[] = [
  { id: "find", label: "Find direct" },
  { id: "browse", label: "Browse stays" },
  { id: "calculator", label: "Savings calculator" },
  { id: "hosts", label: "For hosts" },
];

function routeFromHash(): Route {
  const raw = window.location.hash.replace(/^#\/?/, "").split(/[?]/)[0];
  if (raw === "prospector") return "prospector";
  return ROUTES.some((r) => r.id === raw) ? (raw as Route) : "find";
}

export function navigate(route: Route) {
  window.location.hash = `/${route}`;
}

export function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);

  useEffect(() => {
    const onChange = () => {
      setRoute(routeFromHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return (
    <div className="app">
      <div className="sample-banner" role="note">
        Early preview. Only homes you verify appear here, and nothing is shown as verified until a person confirms it.
      </div>
      <header className="site-header">
        <a className="brand" href="#/find" aria-label="Coast Direct home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="30" height="30">
              <circle cx="16" cy="16" r="15" fill="#0e6b6f" />
              <path d="M5 19c3-3 5-3 8 0s5 3 8 0 4-3 6-1" fill="none" stroke="#f6f0e4" strokeWidth="2" strokeLinecap="round" />
              <circle cx="21" cy="11" r="3" fill="#e56b47" />
            </svg>
          </span>
          <span className="brand-text">
            Coast Direct
            <small>Mississippi Gulf Coast</small>
          </span>
        </a>
        <nav aria-label="Main">
          {ROUTES.map((r) => (
            <a key={r.id} href={`#/${r.id}`} className={route === r.id ? "active" : undefined} aria-current={route === r.id ? "page" : undefined}>
              {r.label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        {route === "find" && <FindPage />}
        {route === "browse" && <BrowsePage />}
        {route === "calculator" && <CalculatorPage />}
        {route === "hosts" && <HostsPage />}
        {route === "prospector" && <ProspectorPage />}
      </main>

      <footer className="site-footer">
        <p>
          Coast Direct is independently owned and is not affiliated with, endorsed by, or sponsored by Airbnb or Vrbo.
          Those names belong to their owners and appear only to identify the listings you paste.
        </p>
        <p>
          The owner of Coast Direct also operates a vacation rental management company. Those homes follow the same
          verification rules and are never ranked or highlighted above any other host.
        </p>
        <p>Savings shown are estimates. Check your own payout statements and booking totals before you decide.</p>
        <p className="muted-light">
          <a href="#/prospector">Internal: prospecting tool</a>
        </p>
      </footer>
    </div>
  );
}
