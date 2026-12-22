import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon, type AppIconName } from "../../app/AppIcon";
import { EmptyState, PageHeader } from "../shared/Shared";

function bool(value: boolean | number | null | undefined) {
  return value === true || value === 1;
}

export function ProviderSettingsPage() {
  const navigate = useNavigate();
  const { locale, session, preferences, subscriptions, savePreferences } = useApp();
  const [searchParams] = useSearchParams();
  const L = (fr: string, en: string) => (locale === "en-CA" ? en : fr);

  // Retour de Stripe (anciens liens « parametres?payouts=... ») : les versements ont maintenant leur propre écran.
  const payoutReturn = searchParams.get("payouts");
  if (payoutReturn) return <Navigate replace to={`/${locale}/pro/versements?payouts=${encodeURIComponent(payoutReturn)}`} />;

  const currentSubscription = subscriptions.find((item) => ["active", "trial", "past_due"].includes(item.status));
  const planName = currentSubscription?.plan_name ?? currentSubscription?.plan_code ?? L("Gratuit", "Free");

  const preferenceRows: { key: "email_messages_enabled" | "email_quotes_enabled" | "email_billing_enabled" | "push_enabled"; title: string; body: string }[] = [
    { key: "email_quotes_enabled", title: L("Nouvelles demandes et offres", "New requests and offers"), body: L("Soyez parmi les premiers à répondre aux demandes près de chez vous.", "Be among the first to reply to requests near you.") },
    { key: "email_messages_enabled", title: L("Nouveaux messages", "New messages"), body: L("Un courriel quand un client vous écrit.", "An email when a client writes to you.") },
    { key: "email_billing_enabled", title: L("Abonnement et versements", "Subscription and payouts"), body: L("Suivi de vos forfaits et versements par courriel. Les reçus de paiement sont toujours envoyés.", "Plan and payout updates by email. Payment receipts are always sent.") },
    { key: "push_enabled", title: L("Notifications sur cet appareil", "Notifications on this device"), body: L("Alertes instantanées sur votre téléphone ou ordinateur.", "Instant alerts on your phone or computer.") },
  ];

  const shortcuts: { icon: AppIconName; title: string; body: string; href: string }[] = [
    { icon: "wallet", title: L("Versements", "Payouts"), body: L("Compte bancaire et gains", "Bank account and earnings"), href: `/${locale}/pro/versements` },
    { icon: "subscription", title: L("Abonnement", "Subscription"), body: L(`Forfait actuel : ${planName}`, `Current plan: ${planName}`), href: `/${locale}/pro/abonnement` },
    { icon: "profile", title: L("Profil public", "Public profile"), body: L("Ce que voient les clients", "What clients see"), href: `/${locale}/pro/profil` },
    { icon: "settings", title: L("Compte personnel", "Personal account"), body: L("Nom, téléphone, mot de passe", "Name, phone, password"), href: `/${locale}/app/parametres` },
  ];

  return (
    <section className="stack stack-xl">
      <PageHeader
        title={L("Paramètres", "Settings")}
        subtitle={L("Choisissez comment vous êtes prévenu et accédez aux réglages de votre compte prestataire.", "Choose how you get notified and reach your provider account settings.")}
      />

      <section className="panel panel-clean">
        <div className="section-head">
          <div>
            <h2>{L("Notifications", "Notifications")}</h2>
            <p className="section-copy">{L("Les changements sont enregistrés automatiquement.", "Changes save automatically.")}</p>
          </div>
        </div>
        {preferences ? (
          <div className="pref-list">
            {preferenceRows.map((row) => (
              <label className="pref-row" key={row.key}>
                <span>
                  <strong>{row.title}</strong>
                  <small>{row.body}</small>
                </span>
                <input
                  checked={bool(preferences[row.key])}
                  className="switch"
                  onChange={(event) => void savePreferences({ [row.key]: event.target.checked })}
                  role="switch"
                  type="checkbox"
                />
              </label>
            ))}
          </div>
        ) : (
          <EmptyState icon="alert" title={L("Préférences indisponibles pour le moment.", "Preferences are unavailable right now.")} body={L("Réessayez dans quelques instants.", "Please try again in a moment.")} />
        )}
      </section>

      <section className="panel panel-clean">
        <div className="section-head">
          <div>
            <h2>{L("Compte", "Account")}</h2>
            <p className="section-copy">
              {session?.user.email}
              {session?.user.email_verified_at ? ` · ${L("courriel vérifié", "email verified")}` : ` · ${L("courriel non vérifié", "email not verified")}`}
            </p>
          </div>
        </div>
        <div className="shortcut-grid">
          {shortcuts.map((item) => (
            <button className="shortcut-card" key={item.href} onClick={() => navigate(item.href)} type="button">
              <span className="shortcut-icon"><AppIcon name={item.icon} /></span>
              <span>
                <strong>{item.title}</strong>
                <small>{item.body}</small>
              </span>
              <AppIcon className="shortcut-chevron" name="arrow-right" />
            </button>
          ))}
        </div>
      </section>
    </section>
  );
}
