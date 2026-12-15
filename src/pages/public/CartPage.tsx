import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { createOrder, getFixedServiceCatalog } from "../../lib/api";
import { clearCart, nextQuantity, setCartQuantity, useCart } from "../../lib/cart";
import type { FixedServiceCatalog } from "../../types";
import { ItemRow, PriceSummary, useOrderPreview } from "./FixedShared";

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

/** Panier : prestations choisies (modifiables), lieu et date, puis paiement Stripe. */
export function CartPage() {
  const navigate = useNavigate();
  const { locale, session, zones } = useApp();
  const en = locale === "en-CA";
  const cart = useCart();

  const [catalog, setCatalog] = useState<FixedServiceCatalog | null>(null);
  const [loadError, setLoadError] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [zoneId, setZoneId] = useState("");
  const [date, setDate] = useState(todayPlus(2));
  const [slot, setSlot] = useState(TIME_SLOTS[0].value);
  const [address, setAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const zoneOptions = useMemo(() => zones.filter((zone) => zone.type === "city" || zone.type === "sector"), [zones]);
  const slug = cart?.service_slug ?? "";

  useEffect(() => {
    if (!slug) return;
    setLoadError("");
    getFixedServiceCatalog(locale, slug).then(setCatalog).catch((error: Error) => setLoadError(error.message));
  }, [locale, slug]);

  useEffect(() => {
    if (!zoneId && zoneOptions.length > 0) setZoneId(zoneOptions.find((zone) => zone.type === "city")?.id ?? zoneOptions[0].id);
  }, [zoneOptions, zoneId]);

  const quantities = cart?.quantities ?? {};
  const { preview, error: previewError, lines } = useOrderPreview(locale, catalog?.service.id ?? null, quantities, urgent);

  function change(itemId: string, delta: number) {
    if (!catalog) return;
    const item = catalog.items.find((entry) => entry.id === itemId);
    if (!item) return;
    setCartQuantity(catalog.service, itemId, nextQuantity(item, quantities[itemId] ?? 0, delta), () => true);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!catalog || lines.length === 0) return;
    if (!session) {
      navigate(`/${locale}/connexion?next=${encodeURIComponent(`/${locale}/panier`)}`);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const [start, end] = slot.split("-");
      const origin = window.location.origin;
      const result = await createOrder(session, locale, {
        service_id: catalog.service.id,
        items: lines,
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
      clearCart();
      window.location.href = result.checkout_url;
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : en ? "Booking failed." : "La réservation a échoué.");
      setSubmitting(false);
    }
  }

  if (!cart) {
    return (
      <section className="panel panel-clean cart-empty">
        <h1>{en ? "Your cart is empty" : "Votre panier est vide"}</h1>
        <p>{en ? "Browse fixed-price services and add what you need with +." : "Parcourez les services à prix fixe et ajoutez ce qu'il vous faut avec +."}</p>
        <Link className="primary-button" to={`/${locale}/prix-fixe`}>{en ? "See the catalogue" : "Voir le catalogue"}</Link>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="panel panel-clean">
        <p className="notice notice-error">{loadError}</p>
        <button className="ghost-button" onClick={() => { clearCart(); navigate(`/${locale}/prix-fixe`); }} type="button">
          {en ? "Empty cart" : "Vider le panier"}
        </button>
      </section>
    );
  }

  if (!catalog) {
    return (
      <section className="panel panel-clean">
        <div className="skeleton-line" style={{ width: "60%" }} />
        <div className="skeleton-line" style={{ width: "100%" }} />
      </section>
    );
  }

  const selectedItems = catalog.items.filter((item) => (quantities[item.id] ?? 0) > 0);

  return (
    <form className="booking-layout" onSubmit={(event) => void handleSubmit(event)}>
      <div className="stack stack-lg">
        <section className="booking-card">
          <div className="booking-card-head booking-card-head-split">
            <div>
              <h1 className="booking-title">{en ? "Cart" : "Panier"}</h1>
              <p className="booking-subtitle">{catalog.service.name}</p>
            </div>
            <Link className="ghost-button compact-button" to={`/${locale}/reserver/${catalog.service.slug}`}>
              {en ? "+ Add services" : "+ Ajouter des prestations"}
            </Link>
          </div>
          {selectedItems.length === 0 ? (
            <p className="booking-empty">{en ? "No services selected." : "Aucune prestation sélectionnée."}</p>
          ) : (
            <ul className="booking-items">
              {selectedItems.map((item) => (
                <ItemRow
                  icon={catalog.service.category_icon}
                  item={item}
                  key={item.id}
                  locale={locale}
                  onChange={(delta) => change(item.id, delta)}
                  quantity={quantities[item.id] ?? 0}
                />
              ))}
            </ul>
          )}
          <button className="text-link-button" onClick={() => { clearCart(); navigate(`/${locale}/prix-fixe`); }} type="button">
            {en ? "Empty cart" : "Vider le panier"}
          </button>
        </section>

        <section className="booking-card">
          <h2 className="booking-section-title">{en ? "When and where" : "Quand et où"}</h2>
          <div className="booking-fields booking-fields-grid">
            <label>
              <span>{en ? "City / area" : "Ville / secteur"}</span>
              <select onChange={(event) => setZoneId(event.target.value)} required value={zoneId}>
                {zoneOptions.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
              </select>
            </label>
            <label>
              <span>{en ? "Address" : "Adresse"}</span>
              <input minLength={3} onChange={(event) => setAddress(event.target.value)} placeholder={en ? "Street and number" : "Numéro et rue"} required value={address} />
            </label>
            <label>
              <span>{en ? "Postal code" : "Code postal"}</span>
              <input maxLength={10} onChange={(event) => setPostalCode(event.target.value)} placeholder="H2X 1Y4" value={postalCode} />
            </label>
            <label>
              <span>Date</span>
              <input min={todayPlus(0)} onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
            </label>
            <label>
              <span>{en ? "Time slot" : "Créneau"}</span>
              <select onChange={(event) => setSlot(event.target.value)} value={slot}>
                {TIME_SLOTS.map((item) => <option key={item.value} value={item.value}>{en ? item.en : item.fr}</option>)}
              </select>
            </label>
            {catalog.service.urgent_allowed ? (
              <label className="booking-check">
                <input checked={urgent} onChange={(event) => setUrgent(event.target.checked)} type="checkbox" />
                <span>{en ? "Urgent intervention" : "Intervention urgente"} (+{Math.round(catalog.settings.urgent_surcharge_bps / 100)} %)</span>
              </label>
            ) : null}
            <label className="booking-field-wide">
              <span>{en ? "Notes for the provider (optional)" : "Précisions pour le prestataire (optionnel)"}</span>
              <textarea maxLength={2000} onChange={(event) => setNotes(event.target.value)} rows={3} value={notes} />
            </label>
          </div>
        </section>
      </div>

      <aside className="booking-side">
        <section className="booking-card booking-summary">
          <h2 className="booking-section-title">{en ? "Summary" : "Récapitulatif"}</h2>
          {preview ? <PriceSummary locale={locale} preview={preview} /> : <p className="booking-empty">{en ? "Calculating..." : "Calcul en cours..."}</p>}
          {previewError ? <p className="notice notice-error">{previewError}</p> : null}
          {submitError ? <p className="notice notice-error">{submitError}</p> : null}
          <button className="primary-button booking-submit" disabled={!preview || submitting || !zoneId} type="submit">
            {submitting ? "..." : session ? (en ? "Pay securely" : "Payer en toute sécurité") : (en ? "Sign in to pay" : "Se connecter pour payer")}
          </button>
          <p className="booking-fineprint">
            {en
              ? `Payment by card via Stripe. Available providers in your area respond and you choose one. With no choice within ${catalog.settings.selection_window_hours} h, you are fully refunded.`
              : `Paiement par carte via Stripe. Les prestataires disponibles de votre zone se manifestent et vous choisissez. Sans choix sous ${catalog.settings.selection_window_hours} h, vous êtes remboursé intégralement.`}
          </p>
        </section>
      </aside>
    </form>
  );
}
