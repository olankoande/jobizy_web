import { useCallback, useEffect, useState } from "react";
import { useApp } from "../../app/AppProvider";
import { AppIcon, type AppIconName } from "../../app/AppIcon";
import { getReceipts } from "../../lib/api";
import type { ReceiptSummary } from "../../types";
import { EmptyState, PageHeader, SkeletonBlock } from "./Shared";

const KIND_ICONS: Record<ReceiptSummary["kind"], AppIconName> = {
  order: "cart",
  subscription: "subscription",
  publication: "requests",
};

/** Reçus de paiement de l'utilisateur, à consulter ou à télécharger en PDF. */
export function ReceiptsPage() {
  const { locale, session } = useApp();
  const L = (fr: string, en: string) => (locale === "en-CA" ? en : fr);
  const [receipts, setReceipts] = useState<ReceiptSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    setFailed(false);
    try {
      setReceipts(await getReceipts(session, locale));
    } catch {
      setFailed(true);
    }
  }, [session, locale]);

  useEffect(() => {
    void load();
  }, [load]);

  const money = (cents: number, currency: string) => new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
  const date = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(value));
  const statusOf = (receipt: ReceiptSummary) =>
    receipt.status === "paid"
      ? { label: L("Payé", "Paid"), tone: "success" }
      : receipt.status === "refunded"
        ? { label: L("Remboursé", "Refunded"), tone: "muted" }
        : { label: L("Remboursé en partie", "Partially refunded"), tone: "brand" };

  return (
    <section className="stack stack-xl">
      <PageHeader
        title={L("Mes reçus", "My receipts")}
        subtitle={L("Un reçu pour chaque paiement fait à Jobizy. Il vous est aussi envoyé par courriel.", "A receipt for every payment made to Jobizy. It is also sent to you by email.")}
      />
      <section className="panel panel-clean">
        {failed ? (
          <div className="callout callout-warning" role="alert">
            <AppIcon className="callout-icon" name="alert" />
            <div><strong>{L("Vos reçus n'ont pas pu être chargés.", "Your receipts could not be loaded.")}</strong></div>
            <div className="callout-actions">
              <button className="secondary-button" onClick={() => void load()} type="button">{L("Réessayer", "Try again")}</button>
            </div>
          </div>
        ) : !receipts ? (
          <SkeletonBlock lines={4} />
        ) : receipts.length === 0 ? (
          <EmptyState
            icon="receipt"
            title={L("Aucun reçu pour l'instant.", "No receipts yet.")}
            body={L("Votre reçu apparaîtra ici après votre premier paiement.", "Your receipt will appear here after your first payment.")}
          />
        ) : (
          <ul className="receipt-list">
            {receipts.map((receipt) => {
              const status = statusOf(receipt);
              return (
                <li className="receipt-row" key={receipt.id}>
                  <span className="receipt-icon"><AppIcon name={KIND_ICONS[receipt.kind]} /></span>
                  <div className="receipt-main">
                    <strong>{receipt.title}</strong>
                    <span>{[date(receipt.paid_at), receipt.payment_method].filter(Boolean).join(" · ")}</span>
                    <span>{L("Reçu", "Receipt")} {receipt.number}</span>
                  </div>
                  <div className="receipt-amount">
                    <strong>{money(receipt.total_cents, receipt.currency)}</strong>
                    <span className={`status-pill status-pill-${status.tone}`}>{status.label}</span>
                    {receipt.refunded_cents > 0 ? <small>{L("Remboursé :", "Refunded:")} {money(receipt.refunded_cents, receipt.currency)}</small> : null}
                  </div>
                  <div className="receipt-actions">
                    <a aria-label={`${L("Ouvrir le PDF du reçu", "Open PDF receipt")} ${receipt.number}`} className="secondary-button" href={receipt.pdf_url} rel="noreferrer" target="_blank">
                      <AppIcon className="button-icon" name="receipt" />{L("Ouvrir le PDF", "Open PDF")}
                    </a>
                    {receipt.stripe_receipt_url ? (
                      <a className="receipt-stripe" href={receipt.stripe_receipt_url} rel="noreferrer" target="_blank">{L("Reçu Stripe", "Stripe receipt")}</a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
