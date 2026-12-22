import { uiLocale } from "../../lib/locale";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { PayoutReminder } from "../../components/PayoutCallout";
import { ProviderOnboarding } from "../../components/ProviderOnboarding";
import { getAvailabilities, getProviderServices, getProviderZones } from "../../lib/api";
import { AppIcon } from "../../app/AppIcon";
import { urgencyLabel, EmptyState, isMissionActive, isMissionCompleted, PageHeader, StatCard } from "../shared/Shared";

function formatDate(value?: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat(uiLocale(), { dateStyle: "medium" }).format(new Date(value));
}

export function ProviderDashboardPage() {
  const navigate = useNavigate();
  const { locale, session, matches, missions, subscriptions, plans, providerProfile } = useApp();
  const [hasServices, setHasServices] = useState(false);
  const [hasZones, setHasZones] = useState(false);
  const [hasAvailability, setHasAvailability] = useState(false);
  const [setupLoaded, setSetupLoaded] = useState(false);

  useEffect(() => {
    if (!session) return;
    Promise.all([
      getProviderServices(session, locale as any).catch(() => []),
      getProviderZones(session, locale as any).catch(() => []),
      getAvailabilities(session, locale as any).catch(() => []),
    ]).then(([svcs, zones, avails]) => {
      setHasServices(svcs.filter((s: any) => s.status === "active").length > 0);
      setHasZones(zones.length > 0);
      setHasAvailability(avails.some((a: any) => a.is_active));
      setSetupLoaded(true);
    });
  }, [session, locale]);

  const hotRequests = useMemo(() => matches.filter((item) => !item.responded_at).slice(0, 4), [matches]);
  const answeredCount = useMemo(() => matches.filter((item) => Boolean(item.responded_at)).length, [matches]);
  const activeMissions = useMemo(
    () => missions.filter((mission) => isMissionActive(mission.status)).length,
    [missions],
  );
  const completedMissions = useMemo(
    () => missions.filter((mission) => isMissionCompleted(mission.status)).length,
    [missions],
  );
  const L = (fr: string, en: string) => (locale === "en-CA" ? en : fr);
  const currentSubscription = subscriptions.find((subscription) => ["active", "trial", "past_due"].includes(subscription.status)) ?? null;
  const currentPlan = currentSubscription?.plan_name ?? currentSubscription?.plan_code ?? (locale === "en-CA" ? "Free" : "Gratuit");
  const freePlan = plans.find((plan) => plan.code === "free" || plan.price_cents === 0);
  const responseLimit = currentSubscription ? currentSubscription.response_limit ?? null : freePlan?.response_limit ?? null;
  const remainingResponses = responseLimit == null ? null : Math.max(responseLimit - answeredCount, 0);

  const profileChecks = [
    { done: Boolean(providerProfile?.display_name), label: L("Nom public affiché", "Public name shown") },
    { done: Boolean(providerProfile?.description), label: L("Description de vos services", "Description of your services") },
    { done: Boolean(providerProfile?.logo_url), label: L("Photo ou logo", "Photo or logo") },
    { done: providerProfile?.verification_status === "verified", label: L("Profil vérifié", "Verified profile") },
  ];
  const profileScore = Math.round((profileChecks.filter((item) => item.done).length / profileChecks.length) * 100);

  return (
    <section className="stack stack-xl">
      <PageHeader
        title={<>{L("Bonjour", "Hello")} {session?.user.first_name}</>}
        subtitle={hotRequests.length > 0
          ? L(`${hotRequests.length} demande${hotRequests.length > 1 ? "s attendent" : " attend"} votre réponse.`, `${hotRequests.length} request${hotRequests.length > 1 ? "s are" : " is"} waiting for your reply.`)
          : L("Voici un aperçu de votre activité.", "Here is an overview of your activity.")}
        actions={
          <button className="plan-badge" onClick={() => navigate(`/${locale}/pro/abonnement`)} type="button">
            <AppIcon className="button-icon" name="subscription" />
            <span>
              <strong>{L("Forfait", "Plan")} {currentPlan}</strong>
              {currentSubscription?.ends_at ? <small>{currentSubscription.cancel_at_period_end ? L("Jusqu'au", "Until") : L("Renouvellement le", "Renews on")} {formatDate(currentSubscription.ends_at)}</small> : <small>{L("Gérer mon forfait", "Manage my plan")}</small>}
            </span>
          </button>
        }
      />

      {setupLoaded ? (
        <ProviderOnboarding
          locale={locale}
          providerProfile={providerProfile}
          hasServices={hasServices}
          hasZones={hasZones}
          hasAvailability={hasAvailability}
          hasSentOffer={answeredCount > 0}
        />
      ) : null}

      <PayoutReminder onlyIfInactive />

      <div className="kpi-row">
        <button className="kpi-link" onClick={() => navigate(`/${locale}/pro/demandes`)} type="button">
          <StatCard icon="spark" label={L("Demandes à traiter", "Requests to handle")} value={String(hotRequests.length)} tone="action" />
        </button>
        <button className="kpi-link" onClick={() => navigate(`/${locale}/pro/reponses`)} type="button">
          <StatCard icon="requests" label={L("Offres envoyées", "Offers sent")} value={String(answeredCount)} tone="info" />
        </button>
        <button className="kpi-link" onClick={() => navigate(`/${locale}/pro/missions`)} type="button">
          <StatCard icon="briefcase" label={L("Missions en cours", "Jobs in progress")} value={String(activeMissions)} tone="support" />
        </button>
        <button className="kpi-link" onClick={() => navigate(`/${locale}/pro/missions`)} type="button">
          <StatCard icon="check" label={L("Missions terminées", "Completed jobs")} value={String(completedMissions)} tone="trust" />
        </button>
      </div>

      <section className="panel panel-clean">
        <div className="section-head">
          <h2>{L("Nouvelles demandes près de vous", "New requests near you")}</h2>
          {hotRequests.length > 0 ? (
            <button className="text-link-button" onClick={() => navigate(`/${locale}/pro/demandes`)} type="button">
              {L("Tout voir", "See all")} <AppIcon name="arrow-right" />
            </button>
          ) : null}
        </div>
        {hotRequests.length === 0 ? (
          <EmptyState
            icon="spark"
            title={L("Aucune nouvelle demande pour l'instant.", "No new requests right now.")}
            body={L("Les demandes apparaissent ici selon vos services, vos zones et vos disponibilités. Plus votre profil est complet, plus vous en recevez.", "Requests show up here based on your services, areas and availability. The more complete your profile, the more you receive.")}
            action={
              <button className="secondary-button" onClick={() => navigate(`/${locale}/pro/services`)} type="button">
                {L("Vérifier mes services", "Check my services")}
              </button>
            }
          />
        ) : (
          <div className="row-list">
            {hotRequests.map((match) => (
              <article className="row-card" key={match.id}>
                <span className="row-card-icon"><AppIcon name="requests" /></span>
                <div className="row-card-main">
                  <strong>{match.request_title || match.title || L("Demande", "Request")}</strong>
                  <span className="row-card-meta">
                    <AppIcon className="meta-icon" name="calendar" /> {formatDate(match.desired_date)}
                    {match.description ? <> · {match.description.slice(0, 70)}{match.description.length > 70 ? "…" : ""}</> : null}
                  </span>
                </div>
                <div className="row-card-side">
                  {match.urgency && !["normal", "standard"].includes(match.urgency) ? <span className="count-chip count-chip-brand">{urgencyLabel(locale, match.urgency)}</span> : null}
                  <button className="primary-button compact-button" onClick={() => navigate(`/${locale}/pro/demandes`)} type="button">
                    {L("Envoyer une offre", "Send an offer")}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="dashboard-grid">
        <article className="panel panel-clean">
          <div className="section-head">
            <div>
              <h2>{L("Profil public", "Public profile")}</h2>
              <p className="section-copy">{L("Un profil complet inspire confiance et vous fait gagner plus de missions.", "A complete profile builds trust and wins you more jobs.")}</p>
            </div>
            <span className="score-ring" style={{ ["--score" as string]: `${profileScore}%` }}>{profileScore}%</span>
          </div>
          <ul className="check-list">
            {profileChecks.map((item) => (
              <li className={item.done ? "check-list-done" : ""} key={item.label}>
                <span className="check-list-dot">{item.done ? <AppIcon name="check" /> : null}</span>
                {item.label}
              </li>
            ))}
          </ul>
          <div className="cta-row">
            <button className="secondary-button" onClick={() => navigate(`/${locale}/pro/profil`)} type="button">
              {profileScore === 100 ? L("Voir mon profil", "View my profile") : L("Compléter mon profil", "Complete my profile")}
            </button>
            <button className="ghost-button" onClick={() => navigate(`/${locale}/pro/reputation`)} type="button">
              {L("Avis reçus", "Reviews")}
            </button>
          </div>
        </article>

        <article className="panel panel-clean">
          <div className="section-head">
            <div>
              <h2>{L("Votre forfait", "Your plan")}</h2>
              <p className="section-copy">{L("Un forfait supérieur vous donne plus de réponses et une meilleure place dans les résultats.", "A higher plan gives you more replies and a better position in results.")}</p>
            </div>
          </div>
          <dl className="fact-list">
            <div><dt>{L("Forfait actuel", "Current plan")}</dt><dd>{currentPlan}</dd></div>
            <div><dt>{L("Réponses restantes", "Replies left")}</dt><dd>{remainingResponses == null ? L("Illimitées", "Unlimited") : remainingResponses}</dd></div>
          </dl>
          <div className="cta-row">
            <button className="primary-button" onClick={() => navigate(`/${locale}/pro/abonnement`)} type="button">
              {L("Comparer les forfaits", "Compare plans")}
            </button>
          </div>
        </article>
      </section>
    </section>
  );
}
