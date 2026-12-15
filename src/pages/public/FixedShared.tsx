import { useEffect, useMemo, useRef, useState } from "react";
import { CategoryIcon } from "../../app/CategoryIcon";
import { mediaUrl, previewOrder } from "../../lib/api";
import type { Locale, OrderPreview, ServiceItem } from "../../types";

export function money(cents: number, locale: string, currency = "CAD") {
  return new Intl.NumberFormat(locale === "en-CA" ? "en-CA" : "fr-CA", { style: "currency", currency }).format(cents / 100);
}

export function unitWord(label: string, en: boolean) {
  return label.toLowerCase() === "unité" ? (en ? "unit" : "unité") : label.toLowerCase();
}

/** Image d'une prestation ou d'un service, avec l'icone de la categorie si aucune image. */
export function CatalogImage({ url, icon, alt, size = 32 }: { url?: string | null; icon?: string | null; alt: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const src = mediaUrl(url);
  if (!src || failed) return <CategoryIcon icon={icon} size={size} />;
  return <img alt={alt} loading="lazy" onError={() => setFailed(true)} src={src} />;
}

/** Ligne de prestation comme sur la maquette : image, nom, prix / unite, boutons - et +, total de la ligne. */
export function ItemRow({
  item,
  quantity,
  icon,
  locale,
  onChange,
}: {
  item: ServiceItem;
  quantity: number;
  icon?: string | null;
  locale: Locale;
  onChange: (delta: number) => void;
}) {
  const en = locale === "en-CA";
  return (
    <li className={quantity > 0 ? "booking-item booking-item-selected" : "booking-item"}>
      <div className="booking-item-media">
        <CatalogImage alt={item.name} icon={icon} url={item.image_url} />
      </div>
      <div className="booking-item-body">
        <strong>{item.name}</strong>
        <span className="booking-item-price">
          {money(item.unit_price_cents, locale)} / {unitWord(item.unit_label, en)}
        </span>
        <div className="booking-stepper">
          <button aria-label={en ? "Remove one" : "Retirer"} disabled={quantity === 0} onClick={() => onChange(-1)} type="button">−</button>
          <span aria-live="polite">{quantity}</span>
          <button
            aria-label={en ? "Add one" : "Ajouter"}
            disabled={Boolean(item.max_quantity && quantity >= item.max_quantity)}
            onClick={() => onChange(1)}
            type="button"
          >
            +
          </button>
        </div>
      </div>
      <strong className="booking-item-total">{quantity > 0 ? money(item.unit_price_cents * quantity, locale) : ""}</strong>
    </li>
  );
}

/** Prix calcule par le serveur pour le panier courant. */
export function useOrderPreview(locale: Locale, serviceId: string | null, quantities: Record<string, number>, urgent: boolean) {
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [error, setError] = useState("");
  const seq = useRef(0);
  const lines = useMemo(
    () => Object.entries(quantities).filter(([, quantity]) => quantity > 0).map(([service_item_id, quantity]) => ({ service_item_id, quantity })),
    [quantities],
  );
  const key = JSON.stringify(lines);

  useEffect(() => {
    if (!serviceId || lines.length === 0) {
      setPreview(null);
      setError("");
      return;
    }
    const current = ++seq.current;
    const timer = window.setTimeout(() => {
      previewOrder(locale, { service_id: serviceId, items: lines, urgency: urgent ? "urgent" : "standard" })
        .then((result) => {
          if (current === seq.current) {
            setPreview(result);
            setError("");
          }
        })
        .catch((err: Error) => {
          if (current === seq.current) setError(err.message);
        });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [serviceId, key, urgent, locale]);

  return { preview, error, lines };
}

export function PriceSummary({ preview, locale }: { preview: OrderPreview; locale: Locale }) {
  const en = locale === "en-CA";
  const currency = preview.currency ?? "CAD";
  return (
    <>
      <div className="booking-row"><span>{en ? "Subtotal" : "Sous-total"}</span><span>{money(preview.subtotal_cents, locale, currency)}</span></div>
      {preview.urgent_surcharge_cents > 0 ? (
        <div className="booking-row"><span>{en ? "Urgent surcharge" : "Supplément urgence"}</span><span>{money(preview.urgent_surcharge_cents, locale, currency)}</span></div>
      ) : null}
      <div className="booking-row"><span>{en ? "Travel" : "Déplacement"}</span><span>{money(preview.travel_fee_cents, locale, currency)}</span></div>
      <div className="booking-row"><span>{en ? "Service fee" : "Frais de service"}</span><span>{money(preview.client_service_fee_cents, locale, currency)}</span></div>
      <div className="booking-row booking-row-muted">
        <span>{en ? "Taxes" : "Taxes"}</span>
        <span>{preview.taxes_calculated_at_checkout ? (en ? "Calculated at payment" : "Calculées au paiement") : money(preview.tax_cents, locale, currency)}</span>
      </div>
      <div className="booking-row booking-row-total">
        <span>{preview.taxes_calculated_at_checkout ? (en ? "Total before taxes" : "Total avant taxes") : "Total"}</span>
        <span>{money(preview.total_cents, locale, currency)}</span>
      </div>
    </>
  );
}
