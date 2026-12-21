import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon } from "../../app/AppIcon";
import { getPayoutStatus, openPayoutDashboard, startPayoutOnboarding } from "../../lib/api";
import type { PayoutStatus } from "../../types";
import { PageHeader, SkeletonBlock, StatCard } from "../shared/Shared";

type PayoutStage = "none" | "incomplete" | "action_required" | "verifying" | "active";

function payoutStage(payouts: PayoutStatus | null): PayoutStage {
  if (!payouts?.connected) return "none";
  if (payouts.payouts_enabled) return (payouts.requirements_due?.length ?? 0) > 0 ? "action_required" : "active";
  if (!payouts.details_submitted) return "incomplete";
  if ((payouts.requirements_due?.length ?? 0) > 0) return "action_required";
  return "verifying";
}

/** Versements du prestataire (compte Stripe personnel) : un écran dédié, accessible depuis le menu. */
export function ProviderPayoutsPage() {
  const { locale, session } = useApp();
  const en = locale === "en-CA";
  const L = (fr: string, enText: string) => (en ? enText : fr);
  const [searchParams] = useSearchParams();
  const payoutReturn = searchParams.get("payouts");
  const [payouts, setPayouts] = useState<PayoutStatus | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function load() {
    if (!session) return;
    setLoaded(false);
    setLoadFailed(false);
    getPayoutStatus(session, locale)
      .then(setPayouts)
      .catch(() => { setPayouts(null); setLoadFailed(true); })
      .finally(() => setLoaded(true));
  }

  useEffect(load, [session, locale, payoutReturn]);

  const money = (cents: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "CAD" }).format(cents / 100);
  const date = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(value));

  async function openOnboarding() {
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      const { url } = await startPayoutOnboarding(session, locale);
      window.location.assign(url);
    } catch (err: any) {
      setError(err?.message ?? L("Impossible d'ouvrir la configuration des versements.", "Could not open payout setup."));
      setBusy(false);
    }
  }

  async function openDashboard() {
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      const { url } = await openPayoutDashboard(session, locale);
      window.open(url, "_blank", "noopener");
    } catch (err: any) {
      setError(err?.message ?? L("Impossible d'ouvrir votre tableau de bord Stripe.", "Could not open your Stripe dashboard."));
    } finally {
      setBusy(false);
    }
  }

  const stage = payoutStage(payouts);
  const steps = [
    { done: stage !== "none", label: L("Créer votre compte de versement", "Create your payout account") },
    { done: ["verifying", "active", "action_required"].includes(stage), label: L("Renseigner identité et compte bancaire", "Add identity and bank account") },
    { done: stage === "active", label: L("Vérification par Stripe", "Verification by Stripe") },
  ];
  const status: Record<PayoutStage, { tone: string; title: string; body: string; cta: string }> = {
    none: {
      tone: "info",
      title: L("Activez vos versements pour être payé", "Set up payouts to get paid"),
      body: L(
        "Compte personnel à votre nom (travailleur autonome) : aucun numéro d'entreprise n'est demandé. Stripe vous demandera votre identité, votre date de naissance, votre adresse et le compte bancaire où recevoir vos gains.",
        "A personal account in your own name (self-employed): no business number needed. Stripe will ask for your identity, date of birth, address and the bank account for your earnings.",
      ),
      cta: L("Activer les versements", "Set up payouts"),
    },
    incomplete: {
      tone: "warning",
      title: L("Configuration à terminer", "Setup not finished"),
      body: L("Vous avez commencé la configuration avec Stripe. Terminez-la pour recevoir vos gains.", "You started setting up payouts with Stripe. Finish it to receive your earnings."),
      cta: L("Terminer la configuration", "Finish setup"),
    },
    action_required: {
      tone: "warning",
      title: L("Informations requises", "Information required"),
      body: L("Stripe a besoin de quelques informations de plus pour vous verser vos gains.", "Stripe needs a few more details before it can send your payouts."),
      cta: L("Fournir les informations", "Provide the information"),
    },
    verifying: {
      tone: "info",
      title: L("Vérification en cours", "Verification in progress"),
      body: L("Stripe vérifie vos informations. Cela prend en général quelques minutes, parfois quelques jours. Vous n'avez rien à faire.", "Stripe is checking your information. This usually takes a few minutes, sometimes a few days. Nothing to do on your side."),
      cta: L("Revoir mes informations", "Review my information"),
    },
    active: {
      tone: "success",
      title: L("Versements actifs", "Payouts active"),
      body: L("Vos gains sont versés sur votre compte bancaire après chaque mission terminée.", "Your earnings are sent to your bank account after each completed job."),
      cta: "",
    },
  };
  const current = status[stage];

  return (
    <section className="stack stack-xl">
      <PageHeader
        title={L("Versements", "Payouts")}
        subtitle={L(
          "Le client paie Jobizy à la réservation. Votre part est versée sur votre compte bancaire une fois la mission terminée.",
          "Clients pay Jobizy when booking. Your share is sent to your bank account once the job is completed.",
        )}
      />

      {!loaded ? (
        <SkeletonBlock lines={4} />
      ) : loadFailed ? (
        <div className="callout callout-warning" role="alert">
          <AppIcon className="callout-icon" name="alert" />
          <div>
            <strong>{L("Impossible de charger vos versements.", "Could not load your payouts.")}</strong>
            <p>{L("Vérifiez votre connexion puis réessayez.", "Check your connection and try again.")}</p>
          </div>
          <button className="secondary-button" onClick={load} type="button">{L("Réessayer", "Try again")}</button>
        </div>
      ) : (
        <>
          <section className={`callout callout-${current.tone}`}>
            <AppIcon className="callout-icon" name={stage === "active" ? "check" : stage === "none" || stage === "verifying" ? "info" : "alert"} />
            <div>
              <strong>{current.title}</strong>
              <p>{current.body}</p>
              {payouts?.current_deadline && stage === "action_required" ? (
                <p><b>{L("À faire avant le ", "Due before ")}{date(payouts.current_deadline)}</b></p>
              ) : null}
              {payoutReturn === "refresh" && stage !== "active" ? (
                <p>{L("Le lien Stripe a expiré. Cliquez à nouveau sur le bouton pour continuer.", "The Stripe link expired. Click the button again to continue.")}</p>
              ) : null}
            </div>
            <div className="callout-actions">
              {stage !== "active" ? (
                <button className="primary-button" disabled={busy} onClick={() => void openOnboarding()} type="button">
                  {busy ? L("Ouverture…", "Opening…") : current.cta}
                </button>
              ) : null}
              {payouts?.details_submitted ? (
                <button className={stage === "active" ? "primary-button" : "secondary-button"} disabled={busy} onClick={() => void openDashboard()} type="button">
                  {L("Mon tableau de bord Stripe", "My Stripe dashboard")}
                </button>
              ) : null}
            </div>
          </section>

          {stage !== "active" ? (
            <ol className="step-track" aria-label={L("Étapes", "Steps")}>
              {steps.map((step, index) => (
                <li className={step.done ? "step-track-done" : ""} key={step.label}>
                  <span className="step-track-dot">{step.done ? <AppIcon name="check" /> : index + 1}</span>
                  {step.label}
                </li>
              ))}
            </ol>
          ) : null}

          {error ? <p className="form-error" role="alert">{error}</p> : null}

          <div className="kpi-row kpi-row-2">
            <StatCard icon="clock" label={L("En attente de versement", "Awaiting payout")} tone="action" value={money(payouts?.pending_payout_cents ?? 0)} detail={L("Missions terminées, versement en préparation", "Completed jobs, payout being prepared")} />
            <StatCard icon="wallet" label={L("Déjà versé", "Paid out")} tone="trust" value={money(payouts?.transferred_payout_cents ?? 0)} detail={L("Total envoyé sur votre compte bancaire", "Total sent to your bank account")} />
          </div>

          <p className="fine-print">
            <AppIcon name="shield" /> {L(
              "Les paiements sont traités par Stripe : vos coordonnées bancaires sont saisies directement chez Stripe.",
              "Payments are processed by Stripe: you enter your banking details directly with Stripe.",
            )}
          </p>
        </>
      )}
    </section>
  );
}
