import { uiLocale } from "../../lib/locale";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { getPayoutStatus, openPayoutDashboard, startPayoutOnboarding } from "../../lib/api";
import type { PayoutStatus } from "../../types";
import { EmptyState, notificationTitle, SectionIntro, StatCard } from "../shared/Shared";

function bool(value: boolean | number | null | undefined) {
  return value === true || value === 1;
}

function formatMoney(cents: number) {
  return new Intl.NumberFormat(uiLocale(), { style: "currency", currency: "CAD" }).format(cents / 100);
}

type PayoutStage = "none" | "incomplete" | "action_required" | "verifying" | "active";

function payoutStage(payouts: PayoutStatus | null): PayoutStage {
  if (!payouts?.connected) return "none";
  if (payouts.payouts_enabled) return (payouts.requirements_due?.length ?? 0) > 0 ? "action_required" : "active";
  if (!payouts.details_submitted) return "incomplete";
  if ((payouts.requirements_due?.length ?? 0) > 0) return "action_required";
  return "verifying";
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat(uiLocale(), { dateStyle: "medium" }).format(new Date(value));
}

export function ProviderSettingsPage() {
  const navigate = useNavigate();
  const { locale, session, notifications, preferences, subscriptions, markAllNotificationsRead, savePreferences } = useApp();
  const [searchParams] = useSearchParams();
  const [payouts, setPayouts] = useState<PayoutStatus | null>(null);
  const [payoutBusy, setPayoutBusy] = useState(false);
  const [payoutError, setPayoutError] = useState("");
  const payoutReturn = searchParams.get("payouts");

  useEffect(() => {
    if (!session) return;
    getPayoutStatus(session, locale).then(setPayouts).catch(() => setPayouts(null));
  }, [session, locale, payoutReturn]);

  async function handlePayoutOnboarding() {
    if (!session) return;
    setPayoutBusy(true);
    setPayoutError("");
    try {
      const { url } = await startPayoutOnboarding(session, locale);
      window.location.href = url;
    } catch (err: any) {
      setPayoutError(err?.message ?? (locale === "en-CA" ? "Could not open payout setup." : "Impossible d'ouvrir la configuration des versements."));
      setPayoutBusy(false);
    }
  }

  async function handlePayoutDashboard() {
    if (!session) return;
    setPayoutBusy(true);
    setPayoutError("");
    try {
      const { url } = await openPayoutDashboard(session, locale);
      window.open(url, "_blank", "noopener");
    } catch (err: any) {
      setPayoutError(err?.message ?? (locale === "en-CA" ? "Could not open your Stripe dashboard." : "Impossible d'ouvrir votre tableau de bord Stripe."));
    } finally {
      setPayoutBusy(false);
    }
  }

  const en = locale === "en-CA";
  const stage = payoutStage(payouts);
  const stageLabel: Record<PayoutStage, string> = {
    none: en ? "Payouts not set up" : "Versements non configures",
    incomplete: en ? "Setup not finished" : "Configuration a terminer",
    action_required: en ? "Information required" : "Informations requises",
    verifying: en ? "Verification in progress" : "Verification en cours",
    active: en ? "Payouts active" : "Versements actifs",
  };
  const stageHelp: Record<PayoutStage, string> = {
    none: en
      ? "Your payout account is a personal account in your own name (self-employed individual): no business number is needed. Stripe will ask for your identity, date of birth, address and the bank account where you want to be paid."
      : "Votre compte de versement est un compte personnel a votre nom (travailleur autonome) : aucun numero d'entreprise n'est demande. Stripe vous demandera votre identite, votre date de naissance, votre adresse et le compte bancaire ou recevoir vos gains.",
    incomplete: en ? "You started setting up payouts with Stripe. Finish it to receive your earnings." : "Vous avez commence la configuration avec Stripe. Terminez-la pour recevoir vos gains.",
    action_required: en ? "Stripe needs a few more details before it can send your payouts." : "Stripe a besoin de quelques informations de plus pour vous verser vos gains.",
    verifying: en ? "Stripe is checking your information. This usually takes a few minutes, sometimes up to a few days." : "Stripe verifie vos informations. Cela prend en general quelques minutes, parfois quelques jours.",
    active: en ? "Your earnings are sent to your bank account after each completed job. Change your bank account or see your payouts in your Stripe dashboard." : "Vos gains sont verses sur votre compte bancaire apres chaque mission terminee. Changez de compte bancaire ou consultez vos versements dans votre tableau de bord Stripe.",
  };
  const onboardingLabel: Record<PayoutStage, string> = {
    none: en ? "Set up payouts" : "Activer les versements",
    incomplete: en ? "Finish setup" : "Terminer la configuration",
    action_required: en ? "Provide the information" : "Fournir les informations",
    verifying: en ? "Review my information" : "Revoir mes informations",
    active: "",
  };

  return (
    <section className="stack stack-xl">
      <section className="panel panel-clean">
        <SectionIntro
          eyebrow={locale === "en-CA" ? "Settings" : "Parametres"}
          title={locale === "en-CA" ? "Keep provider notifications, account security and plan reminders easy to manage" : "Garder les notifications prestataire, la securite du compte et les rappels de plan faciles a gerer"}
          body={locale === "en-CA" ? "Choose what notifies you and keep your account ready for new requests." : "Choisissez ce qui vous notifie et gardez votre compte prêt pour les nouvelles demandes."}
          aside={
            <div className="button-group">
              <button className="ghost-button" onClick={() => void markAllNotificationsRead()} type="button">
                {locale === "en-CA" ? "Mark all read" : "Tout marquer comme lu"}
              </button>
              <button className="primary-button" onClick={() => navigate(`/${locale}/pro/abonnement`)} type="button">
                {locale === "en-CA" ? "Manage plan" : "Gerer le plan"}
              </button>
            </div>
          }
        />
        <div className="hero-panel">
          <StatCard label={locale === "en-CA" ? "Unread notifications" : "Notifications non lues"} tone="info" value={String(notifications.filter((item) => !item.is_read).length)} />
          <StatCard label={locale === "en-CA" ? "Current plan" : "Plan actuel"} tone="action" value={subscriptions[0]?.plan_name ?? subscriptions[0]?.plan_code ?? (locale === "en-CA" ? "Free" : "Gratuit")} />
          <StatCard label={locale === "en-CA" ? "Email verified" : "Email verifie"} tone="trust" value={session?.user.email_verified_at ? (locale === "en-CA" ? "Yes" : "Oui") : (locale === "en-CA" ? "No" : "Non")} />
          <StatCard label={locale === "en-CA" ? "Phone number" : "Telephone"} tone="support" value={session?.user.phone || "-"} />
        </div>
      </section>

      <section className="panel panel-clean">
        <SectionIntro
          eyebrow={en ? "Payouts" : "Versements"}
          title={en ? "Get paid for fixed-price jobs" : "Etre paye pour les services a prix fixe"}
          body={en ? "Clients pay Jobizy at booking. Your share is sent to your bank account after the job is completed." : "Le client paie Jobizy a la reservation. Votre part est versee sur votre compte bancaire une fois la mission terminee."}
          aside={
            <div className="button-group">
              {stage !== "active" ? (
                <button className="primary-button" disabled={payoutBusy} onClick={() => void handlePayoutOnboarding()} type="button">
                  {payoutBusy ? "..." : onboardingLabel[stage]}
                </button>
              ) : null}
              {payouts?.details_submitted ? (
                <button className={stage === "active" ? "primary-button" : "ghost-button"} disabled={payoutBusy} onClick={() => void handlePayoutDashboard()} type="button">
                  {en ? "Open my Stripe dashboard" : "Ouvrir mon tableau de bord Stripe"}
                </button>
              ) : null}
            </div>
          }
        />
        <div className="request-card-details">
          <span className={stage === "active" ? "status-chip status-chip-brand" : "status-chip"}>{stageLabel[stage]}</span>
          <span>{en ? "Personal account (individual)" : "Compte personnel (particulier)"}</span>
          {payouts?.current_deadline && stage === "action_required" ? (
            <span>{en ? "Before " : "Avant le "}{formatDate(payouts.current_deadline)}</span>
          ) : null}
        </div>
        <p>{stageHelp[stage]}</p>
        {payoutReturn === "refresh" && stage !== "active" ? (
          <p>{en ? "The Stripe link expired. Click the button again to continue." : "Le lien Stripe a expire. Cliquez a nouveau sur le bouton pour continuer."}</p>
        ) : null}
        {payouts ? (
          <div className="hero-panel">
            <StatCard label={en ? "Awaiting payout" : "En attente de versement"} tone="action" value={formatMoney(payouts.pending_payout_cents)} />
            <StatCard label={en ? "Paid out" : "Deja verse"} tone="trust" value={formatMoney(payouts.transferred_payout_cents)} />
          </div>
        ) : null}
        {payoutError ? <p className="form-error">{payoutError}</p> : null}
      </section>

      <section className="dashboard-grid">
        <article className="panel panel-clean">
          <SectionIntro eyebrow={locale === "en-CA" ? "Notifications" : "Notifications"} title={locale === "en-CA" ? "Delivery preferences" : "Preferences de diffusion"} />
          {preferences ? (
            <div className="toggle-grid">
              <label className="toggle-card"><span>{locale === "en-CA" ? "Message emails" : "Emails messages"}</span><input checked={bool(preferences.email_messages_enabled)} onChange={(event) => void savePreferences({ email_messages_enabled: event.target.checked })} type="checkbox" /></label>
              <label className="toggle-card"><span>{locale === "en-CA" ? "Quote emails" : "Emails devis"}</span><input checked={bool(preferences.email_quotes_enabled)} onChange={(event) => void savePreferences({ email_quotes_enabled: event.target.checked })} type="checkbox" /></label>
              <label className="toggle-card"><span>{locale === "en-CA" ? "Billing emails" : "Emails facturation"}</span><input checked={bool(preferences.email_billing_enabled)} onChange={(event) => void savePreferences({ email_billing_enabled: event.target.checked })} type="checkbox" /></label>
              <label className="toggle-card"><span>{locale === "en-CA" ? "Push notifications" : "Notifications push"}</span><input checked={bool(preferences.push_enabled)} onChange={(event) => void savePreferences({ push_enabled: event.target.checked })} type="checkbox" /></label>
            </div>
          ) : (
            <EmptyState title={locale === "en-CA" ? "Preferences unavailable." : "Preferences indisponibles."} />
          )}
        </article>

        <article className="panel panel-clean">
          <SectionIntro eyebrow={locale === "en-CA" ? "Security and account" : "Securite et compte"} title={locale === "en-CA" ? "Stay ready for demand" : "Rester pret pour la demande"} />
          <div className="stack">
            <article className="list-card">
              <strong>{locale === "en-CA" ? "Security" : "Securite"}</strong>
              <p>{locale === "en-CA" ? "A password update flow can be connected here next. For now, keep verified contact details and a strong password." : "Un vrai changement de mot de passe peut etre branche ici ensuite. Pour l'instant, gardez des coordonnees verifiees et un mot de passe fort."}</p>
            </article>
            <article className="list-card">
              <strong>{locale === "en-CA" ? "Plan reminders" : "Rappels de plan"}</strong>
              <p>{locale === "en-CA" ? "Use plan reminders to avoid missing opportunities when your reply volume grows." : "Utilisez les rappels de plan pour ne pas manquer d'opportunites quand votre volume de reponses augmente."}</p>
            </article>
            <article className="list-card">
              <strong>{locale === "en-CA" ? "Notification strategy" : "Strategie notification"}</strong>
              <p>{locale === "en-CA" ? "Keep hot-request alerts on so the dashboard keeps its immediate-opportunity promise." : "Gardez les alertes de demandes chaudes actives pour que le dashboard tienne sa promesse d'opportunite immediate."}</p>
            </article>
          </div>
        </article>
      </section>

      <section className="panel panel-clean">
        <SectionIntro eyebrow={locale === "en-CA" ? "Recent notifications" : "Notifications recentes"} title={locale === "en-CA" ? "Latest provider-side updates" : "Dernieres mises a jour cote prestataire"} />
        <div className="stack">
          {notifications.length === 0 ? (
            <EmptyState title={locale === "en-CA" ? "No notifications." : "Aucune notification."} />
          ) : (
            notifications.slice(0, 6).map((item) => (
              <article className="list-card" key={item.id}>
                <div className="service-card-header">
                  <div>
                    <strong>{notificationTitle(locale, item)}</strong>
                    <p>{item.body}</p>
                  </div>
                  <span className={bool(item.is_read) ? "status-chip" : "status-chip status-chip-brand"}>
                    {bool(item.is_read) ? (locale === "en-CA" ? "Read" : "Lu") : (locale === "en-CA" ? "Unread" : "Non lu")}
                  </span>
                </div>
                <div className="request-card-details">
                  <span>{formatDate(item.created_at)}</span>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </section>
  );
}
