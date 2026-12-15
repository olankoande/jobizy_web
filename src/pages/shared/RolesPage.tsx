import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon } from "../../app/AppIcon";

/** Mes rôles et activités : le même compte sert de client et de prestataire. */
export function RolesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { locale, session } = useApp();
  const en = locale === "en-CA";
  const L = (fr: string, enText: string) => (en ? enText : fr);
  const providerEnabled = Boolean(session?.user.is_provider_enabled);
  const activeRole = location.pathname.startsWith(`/${locale}/pro`) ? "provider" : "client";

  const clientPoints = [
    L("Publier des demandes sur mesure", "Post custom requests"),
    L("Commander des services à prix fixes", "Order fixed-price services"),
    L("Suivre mes commandes et demandes", "Track my orders and requests"),
    L("Laisser des avis", "Leave reviews"),
  ];
  const providerPoints = [
    L("Recevoir des demandes de clients", "Receive client requests"),
    L("Réaliser des services à prix fixes", "Deliver fixed-price services"),
    L("Gérer mes missions et revenus", "Manage my missions and earnings"),
    L("Développer ma visibilité", "Grow my visibility"),
  ];

  return (
    <section className="stack stack-xl roles-page">
      <header className="page-title">
        <h1>{L("Mes rôles et activités", "My roles and activities")}</h1>
        <p>{L("Utilisez Jobizy comme client, prestataire ou les deux.", "Use Jobizy as a client, a provider or both.")}</p>
      </header>

      <div className="roles-grid">
        <article className={activeRole === "client" ? "role-card role-card-client role-card-current" : "role-card role-card-client"}>
          <div className="role-card-head">
            <span className="role-card-icon"><AppIcon name="profile" /></span>
            <strong>Client</strong>
            <span className="role-status role-status-on"><AppIcon name="check" /> {L("Actif", "Active")}</span>
          </div>
          <ul className="check-list">
            {clientPoints.map((point) => <li key={point}><AppIcon name="check" />{point}</li>)}
          </ul>
        </article>

        <article className={activeRole === "provider" ? "role-card role-card-provider role-card-current" : "role-card role-card-provider"}>
          <div className="role-card-head">
            <span className="role-card-icon"><AppIcon name="briefcase" /></span>
            <strong>{L("Prestataire", "Provider")}</strong>
            {providerEnabled ? (
              <span className="role-status role-status-on"><AppIcon name="check" /> {L("Actif", "Active")}</span>
            ) : (
              <span className="role-status">{L("Inactif", "Inactive")}</span>
            )}
          </div>
          <ul className="check-list">
            {providerPoints.map((point) => <li key={point}><AppIcon name="check" />{point}</li>)}
          </ul>
          {!providerEnabled ? (
            <button className="primary-button" onClick={() => navigate(`/${locale}/pro/activation`)} type="button">
              {L("Activer mon espace prestataire", "Activate my provider space")}
            </button>
          ) : null}
        </article>
      </div>

      <section className="roles-switch">
        <h2>{L("Basculer le rôle actif (affichage principal)", "Switch the active role (main view)")}</h2>
        <div className="roles-switch-buttons">
          <button
            className={activeRole === "client" ? "role-switch-button role-switch-button-active" : "role-switch-button"}
            onClick={() => navigate(`/${locale}/app`)}
            type="button"
          >
            <AppIcon name="profile" />
            {activeRole === "client" ? L("Client (mode actuel)", "Client (current mode)") : "Client"}
          </button>
          <button
            className={activeRole === "provider" ? "role-switch-button role-switch-button-active" : "role-switch-button"}
            onClick={() => navigate(providerEnabled ? `/${locale}/pro` : `/${locale}/pro/activation`)}
            type="button"
          >
            <AppIcon name="briefcase" />
            {activeRole === "provider" ? L("Prestataire (mode actuel)", "Provider (current mode)") : L("Prestataire", "Provider")}
          </button>
        </div>
      </section>
    </section>
  );
}
