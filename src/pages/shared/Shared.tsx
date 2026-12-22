import type { ReactNode } from "react";
import { AppIcon, type AppIconName } from "../../app/AppIcon";

export function StatCard({
  label,
  value,
  detail,
  tone = "default",
  icon,
  delta,
  deltaPositive,
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: "default" | "action" | "trust" | "info" | "support";
  icon?: AppIconName;
  delta?: string;
  deltaPositive?: boolean;
}) {
  return (
    <article className={`metric-card metric-card-${tone}`}>
      {icon ? (
        <span className="metric-card-icon">
          <AppIcon name={icon} />
        </span>
      ) : null}
      <span className="metric-card-label">{label}</span>
      <strong>{value}</strong>
      {delta ? (
        <span className={`metric-card-trend${deltaPositive === true ? " metric-card-trend-up" : deltaPositive === false ? " metric-card-trend-down" : ""}`}>
          {delta}
        </span>
      ) : null}
      {detail ? <small>{detail}</small> : null}
    </article>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon = "inbox",
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  icon?: AppIconName;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon" aria-hidden="true"><AppIcon name={icon} /></span>
      <strong>{title}</strong>
      {body ? <p>{body}</p> : null}
      {action ? <div className="cta-row">{action}</div> : null}
    </div>
  );
}

/** En-tête de page homogène : titre, phrase d'explication et action principale. */
export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="page-head-text">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-head-actions">{actions}</div> : null}
    </header>
  );
}

export function PendingModules({ title, modules }: { title: string; modules: string[] }) {
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">Roadmap</p>
          <h2>{title}</h2>
        </div>
      </div>
      <div className="chip-row">
        {modules.map((item) => (
          <span className="status-chip status-chip-muted" key={item}>
            {item}
          </span>
        ))}
      </div>
    </section>
  );
}

export function SectionIntro({
  eyebrow,
  title,
  body,
  aside,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  aside?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2>{title}</h2>
        {body ? <p className="section-copy">{body}</p> : null}
      </div>
      {aside}
    </div>
  );
}

export function SkeletonBlock({ lines = 3 }: { lines?: number }) {
  return (
    <div className="skeleton-card" aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <span
          key={index}
          className="skeleton-line"
          style={{ width: `${index === lines - 1 ? 58 : 100}%` }}
        />
      ))}
    </div>
  );
}

export function ToneCard({
  tone,
  children,
  className = "",
}: {
  tone: "action" | "trust" | "info" | "support";
  children: ReactNode;
  className?: string;
}) {
  return <article className={`tone-card tone-card-${tone} ${className}`.trim()}>{children}</article>;
}

export function ActionAssistant({
  tone = "info",
  icon = "spark",
  title,
  body,
  items = [],
  action,
}: {
  tone?: "action" | "trust" | "info" | "support";
  icon?: AppIconName;
  title: string;
  body: string;
  items?: string[];
  action?: ReactNode;
}) {
  return (
    <article className={`assistant-card assistant-card-${tone}`}>
      <div className="assistant-card-head">
        <span className="assistant-icon">
          <AppIcon name={icon} />
        </span>
        <div>
          <strong>{title}</strong>
          <p>{body}</p>
        </div>
      </div>
      {items.length > 0 ? (
        <div className="assistant-list">
          {items.map((item) => (
            <div className="assistant-item" key={item}>
              <AppIcon name="check" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      ) : null}
      {action ? <div className="cta-row">{action}</div> : null}
    </article>
  );
}

const STATUS_LABELS: Record<string, { fr: string; en: string; tone: "brand" | "info" | "success" | "muted" | "danger" }> = {
  draft: { fr: "Brouillon", en: "Draft", tone: "muted" },
  pending: { fr: "En attente", en: "Pending", tone: "brand" },
  published: { fr: "Publiée", en: "Published", tone: "info" },
  in_discussion: { fr: "En discussion", en: "In discussion", tone: "brand" },
  awarded: { fr: "Attribuée", en: "Awarded", tone: "success" },
  accepted: { fr: "Acceptée", en: "Accepted", tone: "success" },
  rejected: { fr: "Refusée", en: "Declined", tone: "danger" },
  withdrawn: { fr: "Retirée", en: "Withdrawn", tone: "muted" },
  scheduled: { fr: "Planifiée", en: "Scheduled", tone: "info" },
  in_progress: { fr: "En cours", en: "In progress", tone: "brand" },
  completed: { fr: "Terminée", en: "Completed", tone: "success" },
  closed: { fr: "Clôturée", en: "Closed", tone: "muted" },
  cancelled: { fr: "Annulée", en: "Cancelled", tone: "danger" },
  expired: { fr: "Expirée", en: "Expired", tone: "muted" },
  active: { fr: "Actif", en: "Active", tone: "success" },
  inactive: { fr: "Inactif", en: "Inactive", tone: "muted" },
  suspended: { fr: "Suspendu", en: "Suspended", tone: "danger" },
  open: { fr: "Ouverte", en: "Open", tone: "info" },
  sent: { fr: "Envoyée", en: "Sent", tone: "info" },
  submitted: { fr: "Envoyée", en: "Submitted", tone: "info" },
  closed_lost: { fr: "Clôturée", en: "Closed", tone: "muted" },
  payment_pending: { fr: "Paiement en attente", en: "Payment pending", tone: "brand" },
  paid: { fr: "Payée", en: "Paid", tone: "success" },
  failed: { fr: "Échouée", en: "Failed", tone: "danger" },
  refunded: { fr: "Remboursée", en: "Refunded", tone: "muted" },
  transferred: { fr: "Versé", en: "Paid out", tone: "success" },
  trial: { fr: "Essai", en: "Trial", tone: "info" },
  past_due: { fr: "Paiement en retard", en: "Payment overdue", tone: "danger" },
  verified: { fr: "Vérifié", en: "Verified", tone: "success" },
  unverified: { fr: "Non vérifié", en: "Not verified", tone: "muted" },
  approved: { fr: "Approuvé", en: "Approved", tone: "success" },
  under_review: { fr: "En vérification", en: "Under review", tone: "brand" },
  hidden: { fr: "Masqué", en: "Hidden", tone: "muted" },
  resolved: { fr: "Résolu", en: "Resolved", tone: "success" },
  // Statuts de mission renvoyés par le serveur (français)
  confirmee: { fr: "Confirmée", en: "Confirmed", tone: "info" },
  planifiee: { fr: "Planifiée", en: "Scheduled", tone: "info" },
  en_cours: { fr: "En cours", en: "In progress", tone: "brand" },
  terminee: { fr: "Terminée", en: "Completed", tone: "success" },
  annulee: { fr: "Annulée", en: "Cancelled", tone: "danger" },
  en_litige: { fr: "En litige", en: "Disputed", tone: "danger" },
};

const MISSION_ACTIVE = ["confirmee", "planifiee", "en_cours", "scheduled", "in_progress", "en_litige"];
const MISSION_DONE = ["terminee", "completed"];
const MISSION_CANCELLED = ["annulee", "cancelled"];

export function isMissionActive(status?: string | null) {
  return MISSION_ACTIVE.includes(status ?? "");
}
export function isMissionCompleted(status?: string | null) {
  return MISSION_DONE.includes(status ?? "");
}
export function isMissionCancelled(status?: string | null) {
  return MISSION_CANCELLED.includes(status ?? "");
}

export function statusLabel(locale: string, status?: string | null) {
  if (!status) return "-";
  const entry = STATUS_LABELS[status];
  if (entry) return locale === "en-CA" ? entry.en : entry.fr;
  const pretty = status.replace(/_/g, " ");
  return pretty.charAt(0).toUpperCase() + pretty.slice(1);
}

const NOTIFICATION_TITLES: Record<string, [fr: string, en: string]> = {
  request_published: ["Demande publiée", "Request posted"],
  request_cancelled: ["Demande annulée", "Request cancelled"],
  request_matched: ["Nouvelle opportunité disponible", "New opportunity available"],
  new_match: ["Nouvelle demande disponible", "New request available"],
  new_match_for_provider: ["Nouvelle demande disponible", "New request available"],
  quote_received: ["Nouvelle offre reçue", "New quote received"],
  new_quote: ["Nouvelle offre reçue", "New quote received"],
  new_quote_received: ["Nouvelle offre reçue", "New quote received"],
  quote_withdrawn: ["Offre retirée", "Quote withdrawn"],
  quote_rejected: ["Offre non retenue", "Quote not selected"],
  quote_accepted: ["Offre acceptée", "Quote accepted"],
  mission_confirmed: ["Mission confirmée", "Job confirmed"],
  mission_cancelled: ["Mission annulée", "Job cancelled"],
  new_message: ["Nouveau message", "New message"],
  new_message_received: ["Nouveau message", "New message"],
  subscription_updated: ["Abonnement activé", "Subscription activated"],
  subscription_created: ["Abonnement activé", "Subscription activated"],
  subscription_renewed: ["Abonnement renouvelé", "Subscription renewed"],
  subscription_past_due: ["Paiement d'abonnement en retard", "Subscription payment overdue"],
  subscription_cancelled: ["Abonnement annulé", "Subscription cancelled"],
  subscription_expired: ["Abonnement expiré", "Subscription expired"],
  dispute_opened: ["Litige ouvert", "Dispute opened"],
  fixed_order_paid: ["Réservation confirmée", "Booking confirmed"],
  fixed_order_matched: ["Nouvelle commande à prix fixe", "New fixed-price order"],
  fixed_order_expired: ["Commande expirée", "Order expired"],
  order_refunded: ["Remboursement effectué", "Refund issued"],
  payout_adjusted: ["Versement ajusté", "Payout adjusted"],
  payout_sent: ["Versement envoyé", "Payout sent"],
  payouts_enabled: ["Versements activés", "Payouts enabled"],
  payouts_restricted: ["Versements suspendus", "Payouts paused"],
  invoice_available: ["Facture disponible", "Invoice available"],
  request_publication_payment_succeeded: ["Paiement de publication reçu", "Posting payment received"],
  request_publication_payment_failed: ["Paiement de publication refusé", "Posting payment failed"],
  reminder_unread_quote_48h: ["Des offres vous attendent", "Quotes are waiting for you"],
  reminder_no_decision_5d: ["Choisissez votre prestataire", "Choose your provider"],
  reminder_expiring_24h: ["Votre demande expire bientôt", "Your request expires soon"],
};

/** Titre d'une notification dans la langue de l'interface (le backend l'enregistre en français). */
export function notificationTitle(locale: string, item: { type?: string | null; title?: string | null }) {
  const entry = item.type ? NOTIFICATION_TITLES[item.type] : undefined;
  if (entry) return locale === "en-CA" ? entry[1] : entry[0];
  return item.title ?? "";
}

/** Période de facturation d'un plan (« mois », « month »...). */
export function intervalLabel(locale: string, interval?: string | null) {
  const en = locale === "en-CA";
  if (!interval || interval === "monthly" || interval === "month" || interval === "mois") return en ? "month" : "mois";
  if (interval === "yearly" || interval === "year" || interval === "annual" || interval === "an") return en ? "year" : "an";
  if (interval === "weekly" || interval === "week") return en ? "week" : "semaine";
  return interval;
}

/** Niveau d'urgence d'une demande. */
export function urgencyLabel(locale: string, urgency?: string | null) {
  const en = locale === "en-CA";
  switch (urgency) {
    case "urgent": case "high": return "Urgent";
    case "fast": case "rapide": return en ? "Fast" : "Rapide";
    case "low": case "flexible": return "Flexible";
    default: return "Standard";
  }
}

export function StatusChip({ locale, status }: { locale: string; status?: string | null }) {
  const tone = (status && STATUS_LABELS[status]?.tone) || "muted";
  return <span className={`status-pill status-pill-${tone}`}>{statusLabel(locale, status)}</span>;
}
