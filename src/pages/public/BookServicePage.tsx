import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { CategoryIcon } from "../../app/CategoryIcon";
import { createOrder, getFixedServiceCatalog, previewOrder } from "../../lib/api";
import type { FixedServiceCatalog, OrderPreview } from "../../types";

type Cart = Record<string, number>;

function money(cents: number, locale: string, currency = "CAD") {
  return new Intl.NumberFormat(locale === "en-CA" ? "en-CA" : "fr-CA", { style: "currency", currency }).format(cents / 100);
}

function todayPlus(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

const TIME_SLOTS = [
  { value: "08:00-12:00", fr: "Matin (8 h – 12 h)", en: "Morning (8–12)" },
  { value: "12:00-17:00", fr: "Après-midi (12 h – 17 h)", en: "Afternoon (12–5)" },
  { value: "17:00-20:00", fr: "Soirée (17 h – 20 h)", en: "Evening (5–8)" },
];

export function BookServicePage() {
  const { serviceSlug = "" } = useParams();
  const navigate = useNavigate();
  const { locale, session, zones } = useApp();
  const en = locale === "en-CA";
  const storageKey = `jobizy_cart_${serviceSlug}`;

  const [catalog, setCatalog] = useState<FixedServiceCatalog | null>(null);
  const [loadError, setLoadError] = useState("");
  const [cart, setCart] = useState<Cart>(() => {
    try {
      return JSON.parse(window.localStorage.getItem(storageKey) ?? "{}") as Cart;
    } catch {
      return {};
    }
  });
  const [urgent, setUrgent] = useState(false);
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [date, setDate] = useState(todayPlus(2));
  const [slot, setSlot] = useState(TIME_SLOTS[0].value);
  const [address, setAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const previewSeq = useRef(0);

  const zoneOptions = useMemo(() => zones.filter((zone) => zone.type === "city" || zone.type === "sector"), [zones]);

  useEffect(() => {
    setLoadError("");
    getFixedServiceCatalog(locale, serviceSlug)
      .then(setCatalog)
      .catch((error: Error) => setLoadError(error.message));
  }, [locale, serviceSlug]);

  useEffect(() => {
    if (!zoneId && zoneOptions.length > 0) setZoneId(zoneOptions.find((zone) => zone.type === "city")?.id ?? zoneOptions[0].id);
  }, [zoneOptions, zoneId]);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(cart));
  }, [cart, storageKey]);

  const selectedLines = useMemo(
    () => Object.entries(cart).filter(([, quantity]) => quantity > 0).map(([service_item_id, quantity]) => ({ service_item_id, quantity })),
    [cart],
  );

  // Prix recalculé par le serveur à chaque changement du panier.
  useEffect(() => {
    if (!catalog || selectedLines.length === 0) {
      setPreview(null);
      setPreviewError("");
      return;
    }
    const seq = ++previewSeq.current;
    const timer = window.setTimeout(() => {
      previewOrder(locale, { service_id: catalog.service.id, items: selectedLines, urgency: urgent ? "urgent" : "standard" })
        .then((result) => {
          if (seq === previewSeq.current) {
            setPreview(result);
            setPreviewError("");
          }
        })
        .catch((error: Error) => {
          if (seq === previewSeq.current) setPreviewError(error.message);
        });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [catalog, selectedLines, urgent, locale]);

  function changeQuantity(itemId: string, delta: number) {
    const item = catalog?.items.find((entry) => entry.id === itemId);
    if (!item) return;
    setCart((current) => {
      const now = current[itemId] ?? 0;
      const step = Math.max(1, item.quantity_step ?? 1);
      let next = now + delta * step;
      if (delta > 0 && now === 0) next = Math.max(item.min_quantity ?? 1, step);
      if (delta < 0 && next < (item.min_quantity ?? 1)) next = 0;
      if (item.max_quantity && next > item.max_quantity) next = item.max_quantity;
      return { ...current, [itemId]: Math.max(0, next) };
    });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!catalog || selectedLines.length === 0) return;
    if (!session) {
      navigate(`/${locale}/connexion?next=${encodeURIComponent(`/${locale}/reserver/${serviceSlug}`)}`);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const [start, end] = slot.split("-");
      const origin = window.location.origin;
      const result = await createOrder(session, locale, {
        service_id: catalog.service.id,
        items: selectedLines,
        urgency: urgent ? "urgent" : "standard",
        zone_id: zoneId,
        desired_date: date,
        time_window_start: start,
        time_window_end: end,
        address_line: address.trim(),
        postal_code: postalCode.trim() || null,
        description: notes.trim() || null,
        success_url: `${origin}/${locale}/app/demandes?order_payment=success`,
        cancel_url: `${origin}/${locale}/app/demandes?order_payment=cancelled`,
      });
      window.localStorage.removeItem(storageKey);
      window.location.href = result.checkout_url;
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : en ? "Booking failed." : "La réservation a échoué.");
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <section className="panel panel-clean">
        <p className="notice notice-error">{loadError}</p>
        <button className="ghost-button" onClick={() => navigate(`/${locale}/services`)} type="button">
          {en ? "Back to services" : "Retour aux services"}
        </button>
      </section>
    );
  }

  if (!catalog) {
    return (
      <section className="panel panel-clean">
        <div className="skeleton-line" style={{ width: "60%" }} />
        <div className="skeleton-line" style={{ width: "100%" }} />
        <div className="skeleton-line" style={{ width: "80%" }} />
      </section>
    );
  }

  if (catalog.service.pricing_mode !== "fixed" || catalog.items.length === 0 || !catalog.settings.fixed_orders_enabled) {
    return (
      <section className="panel panel-clean">
        <p className="notice">{en ? "This service is available on quote only." : "Ce service fonctionne sur devis."}</p>
        <button className="primary-button" onClick={() => navigate(`/${locale}/app/demandes`)} type="button">
          {en ? "Request a quote" : "Demander un devis"}
        </button>
      </section>
    );
  }

  const currency = preview?.currency ?? "CAD";
  const unitWord = (label: string) => (label.toLowerCase() === "unité" ? (en ? "unit" : "unité") : label.toLowerCase());

  return (
    <form className="booking-layout" onSubmit={(event) => void handleSubmit(event)}>
      <section className="booking-card">
        <div className="booking-card-head">
          <span className="category-icon-box category-icon-box-sm">
            <CategoryIcon icon={catalog.service.category_icon} size={17} />
          </span>
          <div>
            <h1 className="booking-title">{catalog.service.name}</h1>
            <p className="booking-subtitle">{en ? "Select the services you need" : "Sélectionnez les prestations souhaitées"}</p>
          </div>
        </div>

        <ul className="booking-items">
          {catalog.items.map((item) => {
            const quantity = cart[item.id] ?? 0;
            return (
              <li className={quantity > 0 ? "booking-item booking-item-selected" : "booking-item"} key={item.id}>
                <div className="booking-item-media">
                  {item.image_url ? <img alt="" src={item.image_url} /> : <CategoryIcon icon={catalog.service.category_icon} size={28} />}
                </div>
                <div className="booking-item-body">
                  <strong>{item.name}</strong>
                  <span className="booking-item-price">
                    {money(item.unit_price_cents, locale, currency)} / {unitWord(item.unit_label)}
                  </span>
                  <div className="booking-stepper">
                    <button
                      aria-label={en ? "Remove one" : "Retirer"}
                      disabled={quantity === 0}
                      onClick={() => changeQuantity(item.id, -1)}
                      type="button"
                    >
                      −
                    </button>
                    <span aria-live="polite">{quantity}</span>
                    <button
                      aria-label={en ? "Add one" : "Ajouter"}
                      disabled={Boolean(item.max_quantity && quantity >= item.max_quantity)}
                      onClick={() => changeQuantity(item.id, 1)}
                      type="button"
                    >
                      +
                    </button>
                  </div>
                </div>
                <strong className="booking-item-total">{quantity > 0 ? money(item.unit_price_cents * quantity, locale, currency) : ""}</strong>
              </li>
            );
          })}
        </ul>

        {catalog.service.pricing_note ? <p className="booking-note">{catalog.service.pricing_note}</p> : null}
      </section>

      <aside className="booking-side">
        <section className="booking-card">
          <h2 className="booking-section-title">{en ? "When and where" : "Quand et où"}</h2>
          <div className="booking-fields">
            <label className="field-wide">
              <span>{en ? "City / area" : "Ville / secteur"}</span>
              <select onChange={(event) => setZoneId(event.target.value)} required value={zoneId}>
                {zoneOptions.map((zone) => (
                  <option key={zone.id} value={zone.id}>{zone.name}</option>
                ))}
              </select>
            </label>
            <label className="field-wide">
              <span>{en ? "Address" : "Adresse"}</span>
              <input minLength={3} onChange={(event) => setAddress(event.target.value)} placeholder={en ? "Street and number" : "Numéro et rue"} required value={address} />
            </label>
            <label className="field-wide">
              <span>{en ? "Postal code" : "Code postal"}</span>
              <input maxLength={10} onChange={(event) => setPostalCode(event.target.value)} placeholder="H2X 1Y4" value={postalCode} />
            </label>
            <label className="field-wide">
              <span>{en ? "Date" : "Date"}</span>
              <input min={todayPlus(0)} onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
            </label>
            <label className="field-wide">
              <span>{en ? "Time slot" : "Créneau"}</span>
              <select onChange={(event) => setSlot(event.target.value)} value={slot}>
                {TIME_SLOTS.map((item) => (
                  <option key={item.value} value={item.value}>{en ? item.en : item.fr}</option>
                ))}
              </select>
            </label>
            {catalog.service.urgent_allowed ? (
              <label className="booking-check">
                <input checked={urgent} onChange={(event) => setUrgent(event.target.checked)} type="checkbox" />
                <span>
                  {en ? "Urgent intervention" : "Intervention urgente"} (+{Math.round(catalog.settings.urgent_surcharge_bps / 100)} %)
                </span>
              </label>
            ) : null}
            <label className="field-wide">
              <span>{en ? "Notes for the provider (optional)" : "Précisions pour le prestataire (optionnel)"}</span>
              <textarea maxLength={2000} onChange={(event) => setNotes(event.target.value)} rows={3} value={notes} />
            </label>
          </div>
        </section>

        <section className="booking-card booking-summary">
          {preview ? (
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
          ) : (
            <p className="booking-empty">{en ? "Add at least one service to see the price." : "Ajoutez au moins une prestation pour voir le prix."}</p>
          )}
          {previewError ? <p className="notice notice-error">{previewError}</p> : null}
          {submitError ? <p className="notice notice-error">{submitError}</p> : null}
          <button className="primary-button booking-submit" disabled={!preview || submitting || !zoneId} type="submit">
            {submitting ? "..." : session ? (en ? "Pay and book" : "Payer et réserver") : (en ? "Sign in to book" : "Se connecter pour réserver")}
          </button>
          <p className="booking-fineprint">
            {en
              ? `Available providers in your area will respond, and you choose one. With no choice within ${catalog.settings.selection_window_hours} h, you are fully refunded.`
              : `Les prestataires disponibles de votre zone se manifestent et vous choisissez. Sans choix sous ${catalog.settings.selection_window_hours} h, vous êtes remboursé intégralement.`}
          </p>
        </section>
      </aside>
    </form>
  );
}
