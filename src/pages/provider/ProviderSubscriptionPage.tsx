import { uiLocale } from "../../lib/locale";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { EmptyState, SectionIntro } from "../shared/Shared";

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

function statusLabel(status: string, en: boolean) {
  const labels: Record<string, [string, string]> = {
    active: ["Actif", "Active"],
    trial: ["Essai", "Trial"],
    past_due: ["Paiement en retard", "Payment overdue"],
    cancelled: ["Annule", "Cancelled"],
    expired: ["Termine", "Ended"],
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
        <div className="notice notice-success">{en ? "Payment received. Your plan is being activated." : "Paiement recu. Votre forfait est en cours d'activation."}</div>
      ) : checkout === "cancelled" || checkout === "cancel" ? (
        <div className="notice">{en ? "Payment cancelled. Your current plan is unchanged." : "Paiement annule. Votre forfait actuel n'a pas change."}</div>
      ) : null}
      <section className="panel panel-clean">
        <SectionIntro
          eyebrow={locale === "en-CA" ? "Subscription" : "Abonnement"}
          title={locale === "en-CA" ? "Compare plans through business outcomes, not just labels" : "Comparer les plans par resultat business, pas seulement par etiquette"}
          body={locale === "en-CA" ? "Compare the plans and change level whenever you want." : "Comparez les plans et changez de niveau quand vous le souhaitez."}
        />
        <div className="plan-list">
          {plans.map((plan, index) => (
            <article className={index === 1 ? "plan-card highlight-ring plan-card-pro" : "plan-card plan-card-pro"} key={plan.id}>
              <div className="service-card-header">
                <strong>{plan.name}</strong>
                {index === 1 ? <span className="status-chip status-chip-brand">{locale === "en-CA" ? "Recommended" : "Recommande"}</span> : null}
              </div>
              <div className="price-tag">
                <span>{money(plan.price_cents, plan.currency)}</span>
                <small>/{intervalLabel(plan.billing_interval, en)}</small>
              </div>
              <div className="feature-list-inline">
                <span>{locale === "en-CA" ? "Priority" : "Priorite"} {plan.priority_level}</span>
                <span>{locale === "en-CA" ? "Replies" : "Reponses"} {plan.response_limit ?? (locale === "en-CA" ? "Unlimited" : "Illimitees")}</span>
                <span>{locale === "en-CA" ? "Boosted visibility" : "Visibilite renforcee"}</span>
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
                  : pendingPlanId === plan.id ? (en ? "Redirecting..." : "Redirection...") : (en ? "Choose this plan" : "Choisir ce plan")}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="panel panel-clean">
        <SectionIntro
          eyebrow={locale === "en-CA" ? "Current subscription" : "Abonnement actuel"}
          title={locale === "en-CA" ? "Your plan and its dates" : "Votre forfait et ses dates"}
          body={locale === "en-CA" ? "Your current plan, its renewal date and your history." : "Votre forfait actuel, sa date de renouvellement et votre historique."}
        />
        <div className="stack">
          {!current ? (
            <EmptyState
              title={locale === "en-CA" ? "You are on the free plan." : "Vous etes sur le forfait gratuit."}
              body={locale === "en-CA" ? "Choose a plan when you're ready to increase local visibility." : "Choisissez un forfait quand vous etes pret a augmenter votre visibilite locale."}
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
                  <span>{en ? "No end date" : "Sans echeance"}</span>
                ) : current.cancel_at_period_end ? (
                  <span>{en ? "Ends on" : "Se termine le"} {formatDate(current.ends_at, locale)} ({en ? "will not renew" : "non renouvele"})</span>
                ) : (
                  <span>{en ? "Renews on" : "Prochain renouvellement le"} {formatDate(current.ends_at, locale)}</span>
                )}
              </div>
              {current.ends_at && !current.cancel_at_period_end ? (
                <div className="cta-row">
                  <button
                    className="ghost-button"
                    disabled={pendingCancelId === current.id}
                    onClick={async () => {
                      setPendingCancelId(current.id);
                      try {
                        await cancelCurrentSubscription(current.id);
                      } finally {
                        setPendingCancelId(null);
                      }
                    }}
                    type="button"
                  >
                    {pendingCancelId === current.id ? (en ? "Processing..." : "Traitement...") : (en ? "Stop renewal" : "Arreter le renouvellement")}
                  </button>
                </div>
              ) : null}
            </article>
          )}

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
