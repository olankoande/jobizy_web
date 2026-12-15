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

const FAVORITES_KEY = "jobizy_favorite_services";

/** Services mis en favori (coeur sur les cartes), gardés sur cet appareil. */
export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  function toggle(id: string) {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  }
  return { favorites, toggle };
}

/** Carte d'un service à prix fixe : photo, nom, prix de départ, bouton Commander. */
export function ServiceCard({
  service,
  categoryName,
  categoryIcon,
  locale,
  favorite,
  onToggleFavorite,
  onOpen,
}: {
  service: { id: string; name: string; image_url?: string | null; from_price_cents?: number | null; items_count?: number | null };
  categoryName?: string;
  categoryIcon?: string | null;
  locale: Locale;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  onOpen: () => void;
}) {
  const en = locale === "en-CA";
  const price = service.from_price_cents != null
    ? new Intl.NumberFormat(en ? "en-CA" : "fr-CA", { style: "currency", currency: "CAD", maximumFractionDigits: service.from_price_cents % 100 === 0 ? 0 : 2 }).format(service.from_price_cents / 100)
    : null;
  return (
    <article className="svc-card">
      <button aria-label={service.name} className="svc-card-media" onClick={onOpen} type="button">
        <CatalogImage alt={service.name} icon={categoryIcon} size={44} url={service.image_url} />
      </button>
      {onToggleFavorite ? (
        <button
          aria-label={favorite ? (en ? "Remove from favourites" : "Retirer des favoris") : (en ? "Add to favourites" : "Ajouter aux favoris")}
          aria-pressed={favorite}
          className={favorite ? "svc-card-fav svc-card-fav-on" : "svc-card-fav"}
          onClick={onToggleFavorite}
          type="button"
        >
          <svg fill={favorite ? "currentColor" : "none"} height="18" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="18"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" /></svg>
        </button>
      ) : null}
      <div className="svc-card-body">
        <button className="svc-card-name" onClick={onOpen} type="button"><strong>{service.name}</strong></button>
        <div className="svc-card-meta">
          {categoryName ? <span>{categoryName}</span> : null}
          {service.items_count ? <span>{service.items_count} {en ? "options" : "prestations"}</span> : null}
        </div>
        <div className="svc-card-foot">
          {price ? <span className="svc-card-price"><small>{en ? "From" : "Dès"}</small> {price}</span> : <span />}
          <button className="svc-card-cta" onClick={onOpen} type="button">
            {en ? "Order" : "Commander"} →
          </button>
        </div>
      </div>
    </article>
  );
}
