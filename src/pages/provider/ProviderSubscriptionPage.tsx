import { uiLocale } from "../../lib/locale";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon } from "../../app/AppIcon";
import { EmptyState, PageHeader, SectionIntro } from "../shared/Shared";

function money(value: number, currency: string) {
  return new Intl.NumberFormat(uiLocale(), { style: "currency", currency }).format(value / 100);
}

function formatDate(value: string | null | undefined, locale: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(date);
}

const CURRENT_STATUSES = ["active", "trial", "past_due"];

function isRecommended(code: string, index: number) {
  return code ? code === "pro" : index === 1;
}

function priorityLabel(level: number, en: boolean) {
  if (level >= 2) return en ? "Top placement in results" : "Placement en tête des résultats";
  if (level === 1) return en ? "Priority placement in results" : "Placement prioritaire dans les résultats";
  return en ? "Standard placement" : "Placement standard";
}

function statusLabel(status: string, en: boolean) {
  const labels: Record<string, [string, string]> = {
    active: ["Actif", "Active"],
    trial: ["Essai", "Trial"],
    past_due: ["Paiement en retard", "Payment overdue"],
    cancelled: ["Annulé", "Cancelled"],
    expired: ["Terminé", "Ended"],
    inactive: ["En attente de paiement", "Awaiting payment"],
  };
  const label = labels[status];
  return label ? label[en ? 1 : 0] : status;
}

function intervalLabel(interval: string, en: boolean) {
  if (interval === "monthly" || interval === "month") return en ? "month" : "mois";
  if (interval === "yearly" || interval === "year") return en ? "year" : "an";
  return interval;
}

export function ProviderSubscriptionPage() {
  const { locale, plans, subscriptions, subscribeToPlan, cancelCurrentSubscription, refresh } = useApp();
  const [pendingPlanId, setPendingPlanId] = useState<string | null>(null);
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [searchParams] = useSearchParams();
  const checkout = searchParams.get("checkout");
  const en = locale === "en-CA";
  const current = subscriptions.find((subscription) => CURRENT_STATUSES.includes(subscription.status)) ?? null;
  const history = subscriptions.filter((subscription) => subscription !== current);
  const currentPlanId = current?.plan_id ?? plans.find((plan) => plan.price_cents === 0)?.id ?? null;

  // Au retour de Stripe, l'activation arrive par webhook quelques secondes plus tard : on recharge.
  useEffect(() => {
    if (checkout !== "success") return;
    const timers = [2000, 6000, 12000].map((delay) => window.setTimeout(() => void refresh(), delay));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [checkout]);

  return (
    <section className="stack stack-xl">
      {checkout === "success" ? (
        <div className="notice notice-success" role="status"><AppIcon className="notice-icon" name="check" /><span>{en ? "Payment received. Your plan is being activated and your receipt is on its way by email." : "Paiement reçu. Votre forfait est en cours d'activation et votre reçu arrive par courriel."}</span></div>
      ) : checkout === "cancelled" || checkout === "cancel" ? (
        <div className="notice" role="status"><AppIcon className="notice-icon" name="info" /><span>{en ? "Payment cancelled. Your current plan is unchanged." : "Paiement annulé. Votre forfait actuel n'a pas changé."}</span></div>
      ) : null}
      <PageHeader
        title={en ? "Subscription" : "Abonnement"}
        subtitle={en ? "Your plan sets how many requests you can reply to and your position in results." : "Votre forfait détermine le nombre de demandes auxquelles vous pouvez répondre et votre place dans les résultats."}
      />
      <section className="panel panel-clean">
        <SectionIntro
          title={en ? "Compare plans" : "Comparer les forfaits"}
          body={en ? "Change or stop your plan at any time. Payment is secured by Stripe." : "Changez ou arrêtez votre forfait à tout moment. Paiement sécurisé par Stripe."}
        />
        <div className="plan-list">
          {plans.map((plan, index) => (
            <article className={isRecommended(plan.code, index) ? "plan-card highlight-ring plan-card-pro" : "plan-card plan-card-pro"} key={plan.id}>
              <div className="service-card-header">
                <strong>{plan.name}</strong>
                {plan.id === currentPlanId ? <span className="status-chip">{en ? "Your plan" : "Votre forfait"}</span> : isRecommended(plan.code, index) ? <span className="status-chip status-chip-brand">{en ? "Recommended" : "Recommandé"}</span> : null}
              </div>
              <div className="price-tag">
                <span>{money(plan.price_cents, plan.currency)}</span>
                <small>/{intervalLabel(plan.billing_interval, en)}</small>
              </div>
              <div className="feature-list-inline">
                <span>{plan.response_limit == null ? (en ? "Unlimited replies to requests" : "Réponses illimitées aux demandes") : (en ? `Up to ${plan.response_limit} replies to requests` : `Jusqu'à ${plan.response_limit} réponses aux demandes`)}</span>
                <span>{priorityLabel(plan.priority_level, en)}</span>
              </div>
              <button
                className="primary-button"
                disabled={pendingPlanId === plan.id || plan.id === currentPlanId}
                onClick={async () => {
                  setPendingPlanId(plan.id);
                  try {
                    await subscribeToPlan(plan.id);
                  } finally {
                    setPendingPlanId(null);
                  }
                }}
                type="button"
              >
                {plan.id === currentPlanId
                  ? (en ? "Current plan" : "Forfait actuel")
                  : pendingPlanId === plan.id ? (en ? "Redirecting…" : "Redirection…") : (en ? `Choose ${plan.name}` : `Choisir ${plan.name}`)}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="panel panel-clean">
        <SectionIntro
          eyebrow={locale === "en-CA" ? "Current subscription" : "Abonnement actuel"}
          title={en ? "Your plan and its dates" : "Votre forfait et ses dates"}
          body={en ? "Your current plan, its renewal date and your history." : "Votre forfait actuel, sa date de renouvellement et votre historique."}
        />
        <div className="stack">
          {!current ? (
            <EmptyState
              icon="subscription"
              title={en ? "You are on the free plan." : "Vous êtes sur le forfait gratuit."}
              body={en ? "Choose a plan when you're ready to reply to more requests and appear higher in results." : "Choisissez un forfait quand vous êtes prêt à répondre à plus de demandes et à apparaître plus haut dans les résultats."}
            />
          ) : (
            <article className="list-card">
              <div className="service-card-header">
                <div>
                  <strong>{current.plan_name ?? current.plan_code}</strong>
                  <p>{statusLabel(current.status, en)}</p>
                </div>
                <span className={current.status === "past_due" ? "status-chip" : "status-chip status-chip-success"}>{statusLabel(current.status, en)}</span>
              </div>
              <div className="request-card-details">
                <span>{en ? "Since" : "Depuis le"} {formatDate(current.starts_at, locale)}</span>
                {!current.ends_at ? (
                  <span>{en ? "No end date" : "Sans échéance"}</span>
                ) : current.cancel_at_period_end ? (
                  <span>{en ? "Ends on" : "Se termine le"} {formatDate(current.ends_at, locale)} ({en ? "will not renew" : "non renouvelé"})</span>
                ) : (
                  <span>{en ? "Renews on" : "Prochain renouvellement le"} {formatDate(current.ends_at, locale)}</span>
                )}
              </div>
              {current.ends_at && !current.cancel_at_period_end ? (
                confirmCancel ? (
                  <div className="callout callout-warning">
                    <AppIcon className="callout-icon" name="alert" />
                    <div>
                      <strong>{en ? "Stop renewal?" : "Arrêter le renouvellement ?"}</strong>
                      <p>{en ? `You keep your plan until ${formatDate(current.ends_at, locale)}, then you go back to the free plan.` : `Vous gardez votre forfait jusqu'au ${formatDate(current.ends_at, locale)}, puis vous repassez au forfait gratuit.`}</p>
                    </div>
                    <div className="callout-actions">
                      <button className="ghost-button" onClick={() => setConfirmCancel(false)} type="button">{en ? "Keep my plan" : "Garder mon forfait"}</button>
                      <button
                        className="danger-button"
                        disabled={pendingCancelId === current.id}
                        onClick={async () => {
                          setPendingCancelId(current.id);
                          try {
                            await cancelCurrentSubscription(current.id);
                          } finally {
                            setPendingCancelId(null);
                            setConfirmCancel(false);
                          }
                        }}
                        type="button"
                      >
                        {pendingCancelId === current.id ? (en ? "Processing…" : "Traitement…") : (en ? "Stop renewal" : "Arrêter le renouvellement")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="cta-row">
                    <button className="ghost-button" onClick={() => setConfirmCancel(true)} type="button">
                      {en ? "Stop renewal" : "Arrêter le renouvellement"}
                    </button>
                  </div>
                )
              ) : null}
            </article>
          )}

          <div className="cta-row">
            <Link className="ghost-button" to={`/${locale}/pro/recus`}><AppIcon className="button-icon" name="receipt" />{en ? "View my receipts" : "Voir mes reçus"}</Link>
          </div>

          {history.length > 0 ? (
            <div className="stack">
              <strong>{en ? "History" : "Historique"}</strong>
              {history.map((subscription) => (
                <div className="request-card-details" key={subscription.id}>
                  <span>{subscription.plan_name ?? subscription.plan_code}</span>
                  <span>{statusLabel(subscription.status, en)}</span>
                  <span>
                    {formatDate(subscription.starts_at, locale)} - {formatDate(subscription.ends_at, locale)}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </section>
  );
}
