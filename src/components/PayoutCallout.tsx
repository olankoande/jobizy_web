import { useEffect, useState } from "react";
import { useApp } from "../app/AppProvider";
import { AppIcon } from "../app/AppIcon";
import { getPayoutStatus, openPayoutDashboard, startPayoutOnboarding } from "../lib/api";
import type { PayoutStatus } from "../types";

export type PayoutStage = "none" | "incomplete" | "action_required" | "verifying" | "active";

export function payoutStage(payouts: PayoutStatus | null): PayoutStage {
  if (!payouts?.connected) return "none";
  if (payouts.payouts_enabled) return (payouts.requirements_due?.length ?? 0) > 0 ? "action_required" : "active";
  if (!payouts.details_submitted) return "incomplete";
  if ((payouts.requirements_due?.length ?? 0) > 0) return "action_required";
  return "verifying";
}

/** État du compte de versement (Stripe Connect) du prestataire connecté. */
export function usePayoutStatus(reloadKey: string | null = null) {
  const { locale, session } = useApp();
  const [payouts, setPayouts] = useState<PayoutStatus | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  function load() {
    if (!session) return;
    setLoaded(false);
    setLoadFailed(false);
    getPayoutStatus(session, locale)
      .then(setPayouts)
      .catch(() => { setPayouts(null); setLoadFailed(true); })
      .finally(() => setLoaded(true));
  }

  useEffect(load, [session, locale, reloadKey]);

  return { payouts, loaded, loadFailed, load };
}

export function PayoutLoadError({ onRetry }: { onRetry: () => void }) {
  const { locale } = useApp();
  const L = (fr: string, en: string) => (locale === "en-CA" ? en : fr);
  return (
    <div className="callout callout-warning" role="alert">
      <AppIcon className="callout-icon" name="alert" />
      <div>
        <strong>{L("Impossible de charger vos versements.", "Could not load your payouts.")}</strong>
        <p>{L("Vérifiez votre connexion puis réessayez.", "Check your connection and try again.")}</p>
      </div>
      <button className="secondary-button" onClick={onRetry} type="button">{L("Réessayer", "Try again")}</button>
    </div>
  );
}

/** Statut des versements avec le bouton d'activation Stripe. */
export function PayoutCallout({ payouts, payoutReturn = null }: { payouts: PayoutStatus | null; payoutReturn?: string | null }) {
  const { locale, session } = useApp();
  const L = (fr: string, en: string) => (locale === "en-CA" ? en : fr);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </>
  );
}

/**
 * Rappel des versements pour les autres écrans du prestataire.
 * `onlyIfInactive` le masque une fois les versements actifs.
 */
export function PayoutReminder({ onlyIfInactive = false }: { onlyIfInactive?: boolean }) {
  const { payouts, loaded, loadFailed, load } = usePayoutStatus();
  if (!loaded) return null;
  if (loadFailed) return onlyIfInactive ? null : <PayoutLoadError onRetry={load} />;
  if (onlyIfInactive && payoutStage(payouts) === "active") return null;
  return <PayoutCallout payouts={payouts} />;
}
