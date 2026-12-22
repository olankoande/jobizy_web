import { useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { t } from "../content/i18n";
import type { Locale } from "../types";
import { Avatar } from "../components/Avatar";
import { CookieConsent } from "../components/CookieConsent";
import { InstallPrompt } from "../components/InstallPrompt";
import { getConversations } from "../lib/api";
import { cartCount, useCart } from "../lib/cart";
import { useApp } from "./AppProvider";
import { AppIcon, type AppIconName } from "./AppIcon";

type ShellLink = {
  label: string;
  href: string;
  icon: AppIconName;
  badge?: number;
  roles?: boolean;
};

type ShellGroup = { title: string; links: ShellLink[] };

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { locale, session, notice, error, loading, clearNotice, clearError, logout, providerProfile, notifications } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isProviderEnabled = Boolean(session?.user.is_provider_enabled);
  const isProviderRoute = location.pathname.startsWith(`/${locale}/pro`);
  const activeWorkspace = isProviderRoute ? "provider" : "client";
  const isPublic = !session;
  const cart = useCart();
  const itemsInCart = cartCount(cart);
  const unreadCount = notifications.filter((item) => !item.is_read).length;
  const [messagesUnread, setMessagesUnread] = useState(0);

  // Le tiroir se referme dès que la page change, quel que soit le lien ou le bouton utilisé
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Nombre réel de messages non lus : actualisé au changement de page, au retour sur l'onglet et toutes les 30 s
  useEffect(() => {
    if (!session) {
      setMessagesUnread(0);
      return;
    }
    let cancelled = false;
    async function refresh() {
      try {
        const conversations = await getConversations(session!, locale);
        if (!cancelled) setMessagesUnread(conversations.reduce((sum, item) => sum + Number(item.unread_count ?? 0), 0));
      } catch {
        /* garde la dernière valeur connue */
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30_000);
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session, locale, location.pathname]);

  const L = (fr: string, en: string) => (locale === "en-CA" ? en : fr);

  // Les confirmations disparaissent seules ; les erreurs restent jusqu'à ce que l'utilisateur les ferme.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(clearNotice, 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Navigation regroupée par intention : l'utilisateur voit d'abord son activité, puis son offre, puis son compte.
  const clientGroups: ShellGroup[] = [
    {
      title: L("Mon activité", "My activity"),
      links: [
        { label: L("Tableau de bord", "Dashboard"), href: `/${locale}/app`, icon: "home" },
        { label: L("Mes demandes", "My requests"), href: `/${locale}/app/demandes`, icon: "requests" },
        { label: L("Mes commandes", "My orders"), href: `/${locale}/app/demandes?type=commandes`, icon: "cart" },
        { label: L("Mes missions", "My jobs"), href: `/${locale}/app/missions`, icon: "briefcase" },
        { label: t(locale, "messages"), href: `/${locale}/app/messages`, icon: "messages", badge: messagesUnread },
        { label: "Notifications", href: `/${locale}/app/notifications`, icon: "notifications", badge: unreadCount },
      ],
    },
    {
      title: L("Trouver un service", "Find a service"),
      links: [
        { label: L("Services à prix fixes", "Fixed-price services"), href: `/${locale}/prix-fixe`, icon: "tag" },
        { label: L("Toutes les catégories", "All categories"), href: `/${locale}/categories`, icon: "search" },
      ],
    },
    {
      title: L("Mon compte", "My account"),
      links: [
        { label: L("Mes reçus", "My receipts"), href: `/${locale}/app/recus`, icon: "receipt" },
        { label: L("Mes avis", "My reviews"), href: `/${locale}/app/avis`, icon: "reputation" },
        { label: L("Mon profil", "My profile"), href: `/${locale}/app/profil`, icon: "profile" },
        { label: L("Mes rôles", "My roles"), href: `/${locale}/app/roles`, icon: "provider", roles: true },
        { label: L("Paramètres", "Settings"), href: `/${locale}/app/parametres`, icon: "settings" },
      ],
    },
  ];

  const providerGroups: ShellGroup[] = [
    {
      title: L("Mon activité", "My activity"),
      links: [
        { label: L("Tableau de bord", "Dashboard"), href: `/${locale}/pro`, icon: "home" },
        { label: L("Demandes disponibles", "Available requests"), href: `/${locale}/pro/demandes`, icon: "spark" },
        { label: L("Mes offres envoyées", "My sent offers"), href: `/${locale}/pro/reponses`, icon: "requests" },
        { label: L("Mes missions", "My jobs"), href: `/${locale}/pro/missions`, icon: "briefcase" },
        { label: t(locale, "messages"), href: `/${locale}/pro/messages`, icon: "messages", badge: messagesUnread },
        { label: "Notifications", href: `/${locale}/pro/notifications`, icon: "notifications", badge: unreadCount },
      ],
    },
    {
      title: L("Mon offre", "My offer"),
      links: [
        { label: L("Mes services", "My services"), href: `/${locale}/pro/services`, icon: "tag" },
        { label: L("Mes zones", "My areas"), href: `/${locale}/pro/zones`, icon: "location" },
        { label: L("Disponibilités", "Availability"), href: `/${locale}/pro/disponibilites`, icon: "calendar" },
        { label: L("Profil public", "Public profile"), href: `/${locale}/pro/profil`, icon: "profile" },
      ],
    },
    {
      title: L("Revenus et performance", "Earnings & performance"),
      links: [
        { label: L("Versements", "Payouts"), href: `/${locale}/pro/versements`, icon: "wallet" },
        { label: L("Abonnement", "Subscription"), href: `/${locale}/pro/abonnement`, icon: "subscription" },
        { label: L("Mes reçus", "My receipts"), href: `/${locale}/pro/recus`, icon: "receipt" },
        { label: L("Statistiques", "Analytics"), href: `/${locale}/pro/statistiques`, icon: "chart" },
        { label: L("Avis reçus", "Reviews"), href: `/${locale}/pro/reputation`, icon: "reputation" },
      ],
    },
    {
      title: L("Mon compte", "My account"),
      links: [
        { label: L("Mes rôles", "My roles"), href: `/${locale}/pro/roles`, icon: "provider", roles: true },
        { label: L("Paramètres", "Settings"), href: `/${locale}/pro/parametres`, icon: "settings" },
      ],
    },
  ];

  const publicLinks = [
    { label: L("Accueil", "Home"), href: `/${locale}` },
    { label: L("Publier une demande", "Post a request"), href: `/${locale}/app/demandes?nouvelle=1` },
    { label: t(locale, "becomeProvider"), href: `/${locale}/devenir-prestataire` },
    { label: L("Tarifs", "Pricing"), href: `/${locale}/tarifs` },
    { label: L("Aide", "Help"), href: `/${locale}/aide` },
  ];
  const servicesMenu = [
    { label: L("Services à prix fixes", "Fixed-price services"), body: L("Achat immédiat, prix connu d'avance", "Instant booking, known price"), href: `/${locale}/prix-fixe`, icon: "tag" as const },
    { label: L("Toutes les catégories", "All categories"), body: L("Trouver le bon service", "Find the right service"), href: `/${locale}/categories`, icon: "search" as const },
    { label: L("Prestataires", "Providers"), body: L("Profils vérifiés près de chez vous", "Verified profiles near you"), href: `/${locale}/prestataires`, icon: "provider" as const },
    { label: L("Comment ça marche", "How it works"), body: L("Commande ou demande sur mesure", "Order or custom request"), href: `/${locale}/comment-ca-marche`, icon: "spark" as const },
  ];
  const [servicesOpen, setServicesOpen] = useState(false);
  useEffect(() => { setServicesOpen(false); }, [location.pathname]);

  function isLinkActive(href: string) {
    const [path, query] = href.split("?");
    if (location.pathname !== path) return false;
    const current = new URLSearchParams(location.search).get("type") ?? "";
    const wanted = new URLSearchParams(query ?? "").get("type") ?? "";
    return current === wanted;
  }

  // Barre du bas (téléphone) : 4 destinations clés + « Menu » qui ouvre la navigation complète.
  const mobileLinks: ShellLink[] = isProviderRoute
    ? [
        { label: L("Accueil", "Home"), href: `/${locale}/pro`, icon: "home" },
        { label: L("Demandes", "Requests"), href: `/${locale}/pro/demandes`, icon: "spark" },
        { label: L("Missions", "Jobs"), href: `/${locale}/pro/missions`, icon: "briefcase" },
        { label: "Messages", href: `/${locale}/pro/messages`, icon: "messages", badge: messagesUnread },
      ]
    : [
        { label: L("Accueil", "Home"), href: `/${locale}/app`, icon: "home" },
        { label: L("Demandes", "Requests"), href: `/${locale}/app/demandes`, icon: "requests" },
        { label: L("Missions", "Jobs"), href: `/${locale}/app/missions`, icon: "briefcase" },
        { label: "Messages", href: `/${locale}/app/messages`, icon: "messages", badge: messagesUnread },
      ];

  const profileDisplayName = useMemo(() => {
    if (!session) return "";
    const fullName = `${session.user.first_name || ""} ${session.user.last_name || ""}`.trim();
    return fullName || session.user.email;
  }, [session]);

  const activeGroups = activeWorkspace === "provider" ? providerGroups : clientGroups;
  const notificationsHref = activeWorkspace === "provider" ? `/${locale}/pro/notifications` : `/${locale}/app/notifications`;
  const currentProfileHref = activeWorkspace === "provider" ? `/${locale}/pro/profil` : `/${locale}/app/profil`;
  const currentProfileLabel = activeWorkspace === "provider"
    ? (providerProfile?.display_name || t(locale, "providerSpace"))
    : profileDisplayName;

  function switchLocale(nextLocale: Locale) {
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (parts[0] === "fr-CA" || parts[0] === "en-CA") parts[0] = nextLocale;
    else parts.unshift(nextLocale);
    navigate(`/${parts.join("/")}`);
    setMobileMenuOpen(false);
  }

  const brandButton = (
    <button
      className="brand-button"
      onClick={() => {
        setMobileMenuOpen(false);
        navigate(`/${locale}`);
      }}
      type="button"
    >
      <img alt="Jobizy" src="/logo.png" />
      <div>
        <strong>{t(locale, "brand")}</strong>
      </div>
    </button>
  );

  const langSelect = (
    <select aria-label={t(locale, "language")} onChange={(event) => switchLocale(event.target.value as Locale)} value={locale}>
      <option value="fr-CA">FR</option>
      <option value="en-CA">EN</option>
    </select>
  );

  const notices = (
    <>
      {loading ? <div aria-hidden="true" className="sync-bar" /> : null}
      <div aria-live="polite" className="notice-stack">
        {notice ? (
          <div className="notice notice-success" role="status">
            <AppIcon className="notice-icon" name="check" />
            <span>{notice}</span>
            <button aria-label={L("Fermer", "Close")} className="notice-close" onClick={clearNotice} type="button"><AppIcon name="close" /></button>
          </div>
        ) : null}
        {error ? (
          <div className="notice notice-error" role="alert">
            <AppIcon className="notice-icon" name="alert" />
            <span>{error}</span>
            <button aria-label={L("Fermer", "Close")} className="notice-close" onClick={clearError} type="button"><AppIcon name="close" /></button>
          </div>
        ) : null}
      </div>
      {loading ? <span className="sr-only" role="status">{t(locale, "syncInProgress")}</span> : null}
    </>
  );

  const cartButton = (
    <button
      aria-label={itemsInCart > 0 ? (locale === "en-CA" ? `Cart (${itemsInCart})` : `Panier (${itemsInCart})`) : (locale === "en-CA" ? "Cart" : "Panier")}
      className="icon-button icon-button-badge"
      onClick={() => { setMobileMenuOpen(false); navigate(`/${locale}/panier`); }}
      title={locale === "en-CA" ? "Cart" : "Panier"}
      type="button"
    >
      <AppIcon className="button-icon" name="cart" />
      {itemsInCart > 0 ? <span className="icon-badge">{itemsInCart}</span> : null}
    </button>
  );

  function roleSwitch(extraClass: string) {
    return (
      <div className={`role-toggle ${extraClass}`} role="group" aria-label={L("Espace actif", "Active space")}>
        <span className="role-toggle-label">{L("Espace :", "Space:")}</span>
        <button aria-pressed={activeWorkspace === "client"} className={activeWorkspace === "client" ? "role-toggle-active" : ""} onClick={() => { setMobileMenuOpen(false); navigate(`/${locale}/app`); }} type="button">Client</button>
        <button aria-pressed={activeWorkspace === "provider"} className={activeWorkspace === "provider" ? "role-toggle-active" : ""} onClick={() => { setMobileMenuOpen(false); navigate(isProviderEnabled ? `/${locale}/pro` : `/${locale}/pro/activation`); }} type="button">{L("Prestataire", "Provider")}</button>
      </div>
    );
  }

  if (isPublic) {
    return (
      <div className="site-shell site-shell-public">
        <header className="topbar topbar-public">
          <button
            aria-expanded={mobileMenuOpen}
            aria-label={t(locale, "menu")}
            className="secondary-button mobile-nav-toggle"
            onClick={() => setMobileMenuOpen((current) => !current)}
            type="button"
          >
            <AppIcon className="button-icon" name="menu" />
          </button>
          {brandButton}
          {mobileMenuOpen ? <button aria-label={L("Fermer", "Close")} className="public-scrim" onClick={() => setMobileMenuOpen(false)} type="button" /> : null}
          <div className={mobileMenuOpen ? "mobile-menu mobile-menu-open" : "mobile-menu"}>
            <div className="drawer-head">
              <span className="drawer-title"><img alt="" src="/logo.png" />{t(locale, "brand")}</span>
              <button aria-label={L("Fermer", "Close")} className="icon-button" onClick={() => setMobileMenuOpen(false)} type="button">✕</button>
            </div>
            <nav className="topnav" role="navigation">
              <button className={location.pathname === `/${locale}` ? "topnav-active" : ""} onClick={() => navigate(`/${locale}`)} type="button">
                <AppIcon className="button-icon topnav-icon" name="home" />
                {publicLinks[0].label}
              </button>
              <div className={servicesOpen ? "topnav-dropdown topnav-dropdown-open" : "topnav-dropdown"} onMouseLeave={() => setServicesOpen(false)}>
                <button aria-expanded={servicesOpen} className={["/prix-fixe", "/categories", "/prestataires", "/reserver"].some((part) => location.pathname.includes(part)) ? "topnav-active" : ""} onClick={() => setServicesOpen((open) => !open)} onMouseEnter={() => setServicesOpen(true)} type="button">
                  <AppIcon className="button-icon topnav-icon" name="tag" />
                  {L("Services", "Services")}
                  <AppIcon className="button-icon topnav-caret" name="chevron-down" />
                </button>
                <div className="topnav-menu" role="menu">
                  {servicesMenu.map((item) => (
                    <button key={item.href} onClick={() => { navigate(item.href); setServicesOpen(false); setMobileMenuOpen(false); }} role="menuitem" type="button">
                      <span className="topnav-menu-icon"><AppIcon name={item.icon} /></span>
                      <span><strong>{item.label}</strong><small>{item.body}</small></span>
                    </button>
                  ))}
                </div>
              </div>
              {publicLinks.slice(1).map((item) => (
                <button className={location.pathname === item.href ? "topnav-active" : ""} key={item.href} onClick={() => { navigate(item.href); setMobileMenuOpen(false); }} type="button">
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="topbar-actions">
              <div className="public-actions">
                <button aria-label={L("Rechercher", "Search")} className="icon-button" onClick={() => { setMobileMenuOpen(false); navigate(`/${locale}/recherche`); }} type="button">
                  <AppIcon className="button-icon" name="search" />
                </button>
                {cartButton}
                {langSelect}
                <button className="ghost-button" onClick={() => { setMobileMenuOpen(false); navigate(`/${locale}/connexion`); }} type="button">{t(locale, "signIn")}</button>
                <button className="primary-button" onClick={() => { setMobileMenuOpen(false); navigate(`/${locale}/inscription`); }} type="button">{t(locale, "signUp")}</button>
              </div>
            </div>
          </div>
        </header>
        <main className="page-wrap">
          {notices}
          <Outlet />
        </main>

        <CookieConsent locale={locale} />
        <InstallPrompt locale={locale} />
      </div>
    );
  }

  return (
    <div className={`app-layout app-layout-${activeWorkspace}${mobileMenuOpen ? " app-layout-menu-open" : ""}`}>
      <aside className="sidebar" aria-label={locale === "en-CA" ? "Main navigation" : "Navigation principale"}>
        <div className="sidebar-brand">
          {brandButton}
          <button aria-label={L("Fermer le menu", "Close menu")} className="icon-button sidebar-close" onClick={() => setMobileMenuOpen(false)} type="button"><AppIcon name="close" /></button>
        </div>

        {roleSwitch("sidebar-role-switch")}

        <nav className="sidebar-nav">
          {activeGroups.map((group) => (
            <div className="sidebar-group" key={group.title}>
              <p className="sidebar-group-title">{group.title}</p>
              {group.links.map((item) => {
                const badge = item.badge ?? 0;
                return (
                  <NavLink
                    key={item.href}
                    aria-current={isLinkActive(item.href) ? "page" : undefined}
                    className={isLinkActive(item.href) ? "sidebar-link sidebar-link-active" : "sidebar-link"}
                    end
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={badge > 0 ? `${item.label} (${badge})` : item.label}
                    title={item.label}
                    to={item.href}
                  >
                    <AppIcon className="button-icon" name={item.icon} />
                    <span className="sidebar-link-label">
                      {item.label}
                      {item.roles ? <span className="sidebar-role-pill">{isProviderEnabled ? L("Client + Prestataire", "Client + Provider") : "Client"}</span> : null}
                    </span>
                    {badge > 0 ? <span className="sidebar-badge">{badge > 99 ? "99+" : badge}</span> : null}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <button className="sidebar-user-main" onClick={() => navigate(currentProfileHref)} title={currentProfileLabel} aria-label={currentProfileLabel} type="button">
            <Avatar name={profileDisplayName} url={session.user.avatar_url} size={36} />
            <span>
              <strong>{currentProfileLabel}</strong>
              <small>{session.user.email}</small>
            </span>
          </button>
          <button className="sidebar-logout" onClick={logout} title={t(locale, "logout")} aria-label={t(locale, "logout")} type="button">
            <AppIcon className="button-icon" name="logout" />
            {t(locale, "logout")}
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <button
            aria-expanded={mobileMenuOpen}
            aria-label={L("Afficher la navigation", "Show navigation")}
            className="app-topbar-menu"
            onClick={() => setMobileMenuOpen((current) => !current)}
            type="button"
          >
            <AppIcon className="button-icon" name="menu" />
          </button>
          <div className="app-topbar-brand">{brandButton}</div>
          {roleSwitch("role-toggle-topbar")}
          <div className="app-topbar-actions">
            {cartButton}
            <button className="icon-button icon-button-search" onClick={() => navigate(`/${locale}/recherche`)} aria-label={locale === "en-CA" ? "Search" : "Recherche"} type="button">
              <AppIcon className="button-icon" name="search" />
            </button>
            <button
              className="icon-button icon-button-badge"
              onClick={() => navigate(activeWorkspace === "provider" ? `/${locale}/pro/messages` : `/${locale}/app/messages`)}
              aria-label={messagesUnread > 0 ? `Messages (${messagesUnread})` : "Messages"}
              type="button"
            >
              <AppIcon className="button-icon" name="messages" />
              {messagesUnread > 0 ? <span className="icon-badge">{messagesUnread}</span> : null}
            </button>
            <button
              className="icon-button icon-button-badge"
              onClick={() => navigate(notificationsHref)}
              aria-label={unreadCount > 0 ? `Notifications (${unreadCount})` : "Notifications"}
              type="button"
            >
              <AppIcon className="button-icon" name="notifications" />
              {unreadCount > 0 ? <span className="icon-badge">{unreadCount}</span> : null}
            </button>
            {langSelect}
            {isProviderRoute ? (
              <button className="primary-button" onClick={() => navigate(`/${locale}/pro/demandes`)} type="button">
                <AppIcon className="button-icon" name="spark" />
                {L("Demandes disponibles", "Available requests")}
              </button>
            ) : (
              <button className="primary-button" onClick={() => navigate(`/${locale}/app/demandes`)} type="button">
                <AppIcon className="button-icon" name="spark" />
                {t(locale, "publishRequest")}
              </button>
            )}
          </div>
        </header>

        <main className="page-wrap">
          {notices}
          <Outlet />
        </main>
      </div>

      {mobileMenuOpen ? <button aria-label={L("Fermer", "Close")} className="sidebar-scrim" onClick={() => setMobileMenuOpen(false)} type="button" /> : null}

      <CookieConsent locale={locale} />
      <InstallPrompt locale={locale} />

      <nav aria-label={L("Navigation mobile", "Mobile navigation")} className="mobile-bottom-nav">
        {mobileLinks.map((item) => {
          const badge = item.badge ?? 0;
          return (
            <NavLink
              key={item.href}
              className={({ isActive }) => (isActive ? "mobile-bottom-link mobile-bottom-link-active" : "mobile-bottom-link")}
              end={item.href === `/${locale}/app` || item.href === `/${locale}/pro`}
              to={item.href}
            >
              <span className="mobile-link-wrap">
                <AppIcon name={item.icon} />
                {badge > 0 ? <span className="mobile-link-badge">{badge > 99 ? "99+" : badge}</span> : null}
              </span>
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button
          aria-expanded={mobileMenuOpen}
          className={mobileMenuOpen ? "mobile-bottom-link mobile-bottom-link-active" : "mobile-bottom-link"}
          onClick={() => setMobileMenuOpen(true)}
          type="button"
        >
          <span className="mobile-link-wrap">
            <AppIcon name="menu" />
            {unreadCount > 0 ? <span className="mobile-link-badge">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}
          </span>
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
}
