import { useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon } from "../../app/AppIcon";
import { PayoutCallout, PayoutLoadError, payoutStage, usePayoutStatus } from "../../components/PayoutCallout";
import { PageHeader, SkeletonBlock, StatCard } from "../shared/Shared";

/** Versements du prestataire (compte Stripe personnel) : un écran dédié, accessible depuis le menu. */
export function ProviderPayoutsPage() {
  const { locale } = useApp();
  const en = locale === "en-CA";
  const L = (fr: string, enText: string) => (en ? enText : fr);
  const [searchParams] = useSearchParams();
  const payoutReturn = searchParams.get("payouts");
  const { payouts, loaded, loadFailed, load } = usePayoutStatus(payoutReturn);

  const money = (cents: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "CAD" }).format(cents / 100);
  const stage = payoutStage(payouts);
  const steps = [
    { done: stage !== "none", label: L("Créer votre compte de versement", "Create your payout account") },
    { done: ["verifying", "active", "action_required"].includes(stage), label: L("Renseigner identité et compte bancaire", "Add identity and bank account") },
    { done: stage === "active", label: L("Vérification par Stripe", "Verification by Stripe") },
  ];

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
        <PayoutLoadError onRetry={load} />
      ) : (
        <>
          <PayoutCallout payouts={payouts} payoutReturn={payoutReturn} />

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
