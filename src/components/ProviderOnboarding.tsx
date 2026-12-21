import { useNavigate } from "react-router-dom";
import { AppIcon } from "../app/AppIcon";
import type { ProviderProfile } from "../types";

type Step = {
  key: string;
  labelFr: string;
  labelEn: string;
  hintFr: string;
  hintEn: string;
  href: string;
  done: boolean;
};

type Props = {
  locale: string;
  providerProfile: ProviderProfile | null;
  hasServices: boolean;
  hasZones: boolean;
  hasAvailability: boolean;
  hasSentOffer: boolean;
};

export function ProviderOnboarding({ locale, providerProfile, hasServices, hasZones, hasAvailability, hasSentOffer }: Props) {
  const navigate = useNavigate();
  const fr = locale !== "en-CA";

  const steps: Step[] = [
    {
      key: "profile",
      labelFr: "Compléter votre profil",
      labelEn: "Complete your profile",
      hintFr: "Ajoutez un nom, une description et une photo.",
      hintEn: "Add a name, description and photo.",
      href: `/${locale}/pro/profil`,
      done: Boolean(providerProfile?.display_name && providerProfile?.description),
    },
    {
      key: "services",
      labelFr: "Choisir vos services",
      labelEn: "Choose your services",
      hintFr: "Sélectionnez les services que vous proposez.",
      hintEn: "Select the services you offer.",
      href: `/${locale}/pro/services`,
      done: hasServices,
    },
    {
      key: "zones",
      labelFr: "Définir vos zones",
      labelEn: "Define your coverage zones",
      hintFr: "Indiquez les villes où vous intervenez.",
      hintEn: "Set the cities where you operate.",
      href: `/${locale}/pro/zones`,
      done: hasZones,
    },
    {
      key: "availability",
      labelFr: "Configurer vos disponibilités",
      labelEn: "Set your availability",
      hintFr: "Définissez vos créneaux horaires de travail.",
      hintEn: "Define your working time slots.",
      href: `/${locale}/pro/disponibilites`,
      done: hasAvailability,
    },
    {
      key: "offer",
      labelFr: "Envoyer votre première offre",
      labelEn: "Send your first quote",
      hintFr: "Répondez à une demande client pour décrocher votre premier contrat.",
      hintEn: "Reply to a client request to land your first contract.",
      href: `/${locale}/pro/demandes`,
      done: hasSentOffer,
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const progressPct = Math.round((doneCount / steps.length) * 100);
  const allDone = doneCount === steps.length;

  if (allDone) return null;

  const nextStep = steps.find((s) => !s.done);

  return (
    <section className="onboarding-card" aria-label={fr ? "Démarrage" : "Getting started"}>
      <div className="onboarding-head">
        <div>
          <p className="eyebrow">{fr ? "Préparez votre profil" : "Set up your profile"}</p>
          <strong>
            {fr
              ? `${doneCount} étape${doneCount !== 1 ? "s" : ""} sur ${steps.length} — encore ${steps.length - doneCount} pour recevoir plus de demandes`
              : `${doneCount} of ${steps.length} steps — ${steps.length - doneCount} left to receive more requests`}
          </strong>
        </div>
        {nextStep ? (
          <button className="primary-button compact-button" onClick={() => navigate(nextStep.href)} type="button">
            {fr ? nextStep.labelFr : nextStep.labelEn}
            <AppIcon className="button-icon" name="arrow-right" />
          </button>
        ) : null}
      </div>
      <div
        aria-label={fr ? `Progression : ${progressPct} %` : `Progress: ${progressPct}%`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={progressPct}
        className="onboarding-progress"
        role="progressbar"
      >
        <span style={{ width: `${progressPct}%` }} />
      </div>
      <ol className="onboarding-steps">
        {steps.map((step, index) => (
          <li key={step.key}>
            <button
              className={step.done ? "onboarding-step onboarding-step-done" : step === nextStep ? "onboarding-step onboarding-step-next" : "onboarding-step"}
              onClick={() => navigate(step.href)}
              type="button"
            >
              <span className="onboarding-step-dot">{step.done ? <AppIcon name="check" /> : index + 1}</span>
              <span className="onboarding-step-text">
                <strong>{fr ? step.labelFr : step.labelEn}</strong>
                {!step.done ? <small>{fr ? step.hintFr : step.hintEn}</small> : null}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
