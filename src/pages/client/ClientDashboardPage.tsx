import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon, type AppIconName } from "../../app/AppIcon";
import { isMissionActive, StatusChip } from "../shared/Shared";

function formatDate(value: string | null | undefined, locale: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale === "en-CA" ? "en-CA" : "fr-CA", { dateStyle: "medium" }).format(new Date(value));
}

function money(value: number | null | undefined, locale: string) {
  return new Intl.NumberFormat(locale === "en-CA" ? "en-CA" : "fr-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format((value ?? 0) / 100);
}

type Activity = {
  id: string;
  kind: "order" | "request" | "mission";
  title: string;
  date?: string | null;
  status?: string | null;
  offers?: number;
  amount?: number | null;
  href: string;
};

export function ClientDashboardPage() {
  const navigate = useNavigate();
  const { locale, session, requests, missions } = useApp();
  const L = (fr: string, en: string) => (locale === "en-CA" ? en : fr);

  const isOrder = (request: unknown) => (request as { pricing_mode?: string }).pricing_mode === "fixed";
  const customRequests = useMemo(() => requests.filter((request) => !isOrder(request)), [requests]);
  const orders = useMemo(() => requests.filter((request) => isOrder(request)), [requests]);
  const activeRequests = useMemo(() => customRequests.filter((request) => !["closed", "cancelled", "expired"].includes(request.status)), [customRequests]);
  const activeOrders = useMemo(() => orders.filter((request) => !["closed", "cancelled", "expired"].includes(request.status)), [orders]);
  const activeMissions = useMemo(() => missions.filter((mission) => isMissionActive(mission.status)), [missions]);
  const offersReceived = useMemo(() => activeRequests.reduce((sum, request) => sum + Number(request.offers_count ?? 0), 0), [activeRequests]);

  const activity = useMemo<Activity[]>(() => {
    const items: Activity[] = [
      ...requests.map((request) => {
        const raw = request as typeof request & { total_cents?: number | null; created_at?: string | null };
        const order = isOrder(request);
        return {
          id: `r-${request.id}`,
          kind: order ? ("order" as const) : ("request" as const),
          title: request.title || request.service_name || "",
          date: request.published_at ?? raw.created_at,
          status: request.status,
          offers: order ? 0 : Number(request.offers_count ?? 0),
          amount: order ? raw.total_cents ?? null : null,
          href: `/${locale}/app/demandes${order ? "?type=commandes" : ""}`,
        };
      }),
      ...missions.map((mission) => ({
        id: `m-${mission.id}`,
        kind: "mission" as const,
        title: mission.request_title || mission.service_name || "Mission",
        date: mission.started_at ?? mission.created_at,
        status: mission.status,
        amount: mission.quote_price_cents ?? null,
        href: `/${locale}/app/missions`,
      })),
    ];
    return items.sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime()).slice(0, 5);
  }, [requests, missions, locale]);

  const firstName = session?.user.first_name || "";
  const kindLabel: Record<Activity["kind"], string> = {
    order: L("Commande", "Order"),
    request: L("Demande", "Request"),
    mission: "Mission",
  };
  const kindIcon: Record<Activity["kind"], AppIconName> = { order: "cart", request: "requests", mission: "briefcase" };

  const stats: { value: string; label: string; icon: AppIconName; href: string }[] = [
    { value: String(activeRequests.length), label: L("Demandes actives", "Active requests"), icon: "requests", href: `/${locale}/app/demandes` },
    { value: String(activeOrders.length), label: L("Commandes", "Orders"), icon: "cart", href: `/${locale}/app/demandes?type=commandes` },
    { value: String(activeMissions.length), label: L("Missions en cours", "Missions in progress"), icon: "briefcase", href: `/${locale}/app/missions` },
    { value: String(offersReceived), label: L("Offres reçues", "Offers received"), icon: "messages", href: `/${locale}/app/demandes` },
  ];

  return (
    <section className="stack stack-xl dashboard-page">
      <header className="page-title">
        <h1>{L("Bonjour", "Hello")} {firstName} <span aria-hidden="true">👋</span></h1>
        <p>
          {session?.user.is_provider_enabled
            ? L("Votre espace Jobizy (Client & Prestataire)", "Your Jobizy space (Client & Provider)")
            : L("Votre espace Jobizy", "Your Jobizy space")}
        </p>
      </header>

      <div className="dash-stats">
        {stats.map((item) => (
          <button className="dash-stat" key={item.label} onClick={() => navigate(item.href)} type="button">
            <AppIcon className="dash-stat-icon" name={item.icon} />
            <strong>{item.value}</strong>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="dash-actions">
        <button className="dash-action dash-action-blue" onClick={() => navigate(`/${locale}/app/demandes?nouvelle=1`)} type="button">
          <AppIcon className="dash-action-icon" name="requests" />
          <strong>{L("Publier une demande sur mesure", "Post a custom request")}</strong>
          <span>{L("Recevez des offres de prestataires", "Receive offers from providers")} <AppIcon name="arrow-right" /></span>
        </button>
        <button className="dash-action dash-action-orange" onClick={() => navigate(`/${locale}/prix-fixe`)} type="button">
          <AppIcon className="dash-action-icon" name="cart" />
          <strong>{L("Commander un service à prix fixe", "Order a fixed-price service")}</strong>
          <span>{L("Achat rapide, prix garanti", "Fast checkout, guaranteed price")} <AppIcon name="arrow-right" /></span>
        </button>
      </div>

      <section className="activity-panel">
        <div className="section-head">
          <h2>{L("Activité récente", "Recent activity")}</h2>
          <button className="text-link-button" onClick={() => navigate(`/${locale}/app/demandes`)} type="button">
            {L("Voir tout", "See all")} <AppIcon name="arrow-right" />
          </button>
        </div>
        {activity.length === 0 ? (
          <div className="activity-empty">
            <strong>{L("Aucune activité pour l'instant.", "No activity yet.")}</strong>
            <p>{L("Commandez un service à prix fixe ou publiez une demande pour commencer.", "Order a fixed-price service or post a request to get started.")}</p>
          </div>
        ) : (
          <ul className="activity-list">
            {activity.map((item) => (
              <li key={item.id}>
                <button className="activity-row" onClick={() => navigate(item.href)} type="button">
                  <span className={`activity-icon activity-icon-${item.kind}`}><AppIcon name={kindIcon[item.kind]} /></span>
                  <span className="activity-main">
                    <strong><b>{kindLabel[item.kind]} :</b> {item.title}</strong>
                    <small>{formatDate(item.date, locale)}</small>
                  </span>
                  <span className="activity-side">
                    {item.offers && item.offers > 0 ? (
                      <span className="count-chip">{item.offers} {item.offers === 1 ? L("offre", "offer") : L("offres", "offers")}</span>
                    ) : (
                      <StatusChip locale={locale} status={item.status} />
                    )}
                    {item.amount ? <strong className="activity-amount">{money(item.amount, locale)}</strong> : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
