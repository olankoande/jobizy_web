import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon, type AppIconName } from "../../app/AppIcon";
import type { NotificationItem } from "../../types";
import { EmptyState, notificationTitle, PageHeader } from "../shared/Shared";

function bool(value: boolean | number | null | undefined) {
  return value === true || value === 1;
}

type Workspace = "app" | "pro";

/** Où mène une notification : chaque alerte ouvre l'écran où l'utilisateur peut agir. */
function notificationTarget(type: string, workspace: Workspace): { href: string; icon: AppIconName } {
  if (/message/.test(type)) return { href: `${workspace}/messages`, icon: "messages" };
  if (/^(request_matched|new_match|fixed_order_matched)/.test(type)) return { href: "pro/demandes", icon: "spark" };
  if (/^quote_(accepted|rejected|withdrawn)/.test(type)) return { href: "pro/reponses", icon: "requests" };
  if (/quote|^reminder_|^request_/.test(type)) return { href: "app/demandes", icon: "requests" };
  if (/^subscription_/.test(type)) return { href: "pro/abonnement", icon: "subscription" };
  if (/payout/.test(type)) return { href: "pro/versements", icon: "wallet" };
  if (/^invoice/.test(type)) return { href: `${workspace}/recus`, icon: "receipt" };
  if (/^(fixed_order|order_)/.test(type)) return { href: "app/demandes?type=commandes", icon: "cart" };
  if (/^(mission|dispute)/.test(type)) return { href: `${workspace}/missions`, icon: "briefcase" };
  return { href: workspace, icon: "notifications" };
}

function dayBucket(value?: string) {
  if (!value) return "older";
  const date = new Date(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date >= today) return "today";
  if (date.getTime() >= today.getTime() - 6 * 86400000) return "week";
  return "older";
}

export function ClientNotificationsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { locale, notifications, preferences, markAllNotificationsRead, savePreferences } = useApp();
  const L = (fr: string, en: string) => (locale === "en-CA" ? en : fr);
  const workspace: Workspace = location.pathname.startsWith(`/${locale}/pro`) ? "pro" : "app";
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const unreadCount = notifications.filter((item) => !bool(item.is_read)).length;
  const visible = filter === "unread" ? notifications.filter((item) => !bool(item.is_read)) : notifications;

  const groups = useMemo(() => {
    const labels = { today: L("Aujourd'hui", "Today"), week: L("Cette semaine", "This week"), older: L("Plus ancien", "Earlier") };
    const buckets: Record<keyof typeof labels, NotificationItem[]> = { today: [], week: [], older: [] };
    for (const item of visible) buckets[dayBucket(item.created_at)].push(item);
    return (Object.keys(labels) as (keyof typeof labels)[])
      .filter((key) => buckets[key].length > 0)
      .map((key) => ({ key, label: labels[key], items: buckets[key] }));
  }, [visible, locale]);

  const timeFormat = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
  const dateFormat = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
  function when(value?: string) {
    if (!value) return "";
    const date = new Date(value);
    return dayBucket(value) === "today" ? timeFormat.format(date) : dateFormat.format(date);
  }

  const preferenceRows: { key: "email_messages_enabled" | "email_quotes_enabled" | "email_billing_enabled" | "push_enabled"; title: string; body: string }[] = [
    { key: "email_messages_enabled", title: L("Nouveaux messages", "New messages"), body: L("Un courriel quand quelqu'un vous écrit.", "An email when someone writes to you.") },
    { key: "email_quotes_enabled", title: L("Offres et demandes", "Offers and requests"), body: L("Un courriel pour chaque nouvelle offre ou demande.", "An email for each new offer or request.") },
    { key: "email_billing_enabled", title: L("Paiements et factures", "Payments and invoices"), body: L("Suivi de vos forfaits et versements par courriel. Les reçus de paiement sont toujours envoyés.", "Plan and payout updates by email. Payment receipts are always sent.") },
    { key: "push_enabled", title: L("Notifications sur cet appareil", "Notifications on this device"), body: L("Alertes instantanées sur votre téléphone ou ordinateur.", "Instant alerts on your phone or computer.") },
  ];

  return (
    <section className="stack stack-xl">
      <PageHeader
        title="Notifications"
        subtitle={unreadCount > 0
          ? L(`${unreadCount} non lue${unreadCount > 1 ? "s" : ""}. Touchez une notification pour ouvrir l'élément concerné.`, `${unreadCount} unread. Tap a notification to open the related item.`)
          : L("Vous êtes à jour.", "You're all caught up.")}
        actions={unreadCount > 0 ? (
          <button className="secondary-button" onClick={() => void markAllNotificationsRead()} type="button">
            <AppIcon className="button-icon" name="check" />
            {L("Tout marquer comme lu", "Mark all as read")}
          </button>
        ) : null}
      />

      <section className="panel panel-clean">
        <div className="segmented" role="tablist" aria-label={L("Filtrer", "Filter")}>
          <button aria-selected={filter === "all"} className={filter === "all" ? "segmented-active" : ""} onClick={() => setFilter("all")} role="tab" type="button">
            {L("Toutes", "All")} <span className="segmented-count">{notifications.length}</span>
          </button>
          <button aria-selected={filter === "unread"} className={filter === "unread" ? "segmented-active" : ""} onClick={() => setFilter("unread")} role="tab" type="button">
            {L("Non lues", "Unread")} <span className="segmented-count">{unreadCount}</span>
          </button>
        </div>

        {groups.length === 0 ? (
          <EmptyState
            icon="inbox"
            title={filter === "unread" ? L("Aucune notification non lue.", "No unread notifications.") : L("Aucune notification pour l'instant.", "No notifications yet.")}
            body={L("Vous serez averti ici des nouvelles offres, des messages et de l'avancement de vos missions.", "You'll be alerted here about new offers, messages and job progress.")}
          />
        ) : (
          groups.map((group) => (
            <div className="notif-group" key={group.key}>
              <h2 className="notif-group-title">{group.label}</h2>
              <ul className="notif-list">
                {group.items.map((item) => {
                  const target = notificationTarget(item.type, workspace);
                  const unread = !bool(item.is_read);
                  return (
                    <li key={item.id}>
                      <button className={unread ? "notif-row notif-row-unread" : "notif-row"} onClick={() => navigate(`/${locale}/${target.href}`)} type="button">
                        <span className="notif-icon"><AppIcon name={target.icon} /></span>
                        <span className="notif-main">
                          <strong>{notificationTitle(locale, item)}</strong>
                          {item.body ? <span>{item.body}</span> : null}
                        </span>
                        <span className="notif-side">
                          <time dateTime={item.created_at}>{when(item.created_at)}</time>
                          {unread ? <span className="notif-dot" aria-label={L("Non lue", "Unread")} /> : null}
                        </span>
                        <AppIcon className="notif-chevron" name="arrow-right" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>

      <section className="panel panel-clean">
        <div className="section-head">
          <div>
            <h2>{L("Comment être prévenu", "How to be notified")}</h2>
            <p className="section-copy">{L("Choisissez ce que vous recevez en dehors de Jobizy. Les changements sont enregistrés automatiquement.", "Choose what reaches you outside Jobizy. Changes save automatically.")}</p>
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
    </section>
  );
}
