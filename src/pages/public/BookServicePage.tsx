import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { getFixedServiceCatalog } from "../../lib/api";
import { cartCount, nextQuantity, setCartQuantity, useCart } from "../../lib/cart";
import type { FixedServiceCatalog } from "../../types";
import { CatalogImage, ItemRow, money, PriceSummary, useOrderPreview } from "./FixedShared";

/** Fiche d'un service a prix fixe : prestations avec image et quantites, panier a droite. */
export function BookServicePage() {
  const { serviceSlug = "" } = useParams();
  const navigate = useNavigate();
  const { locale } = useApp();
  const en = locale === "en-CA";
  const cart = useCart();

  const [catalog, setCatalog] = useState<FixedServiceCatalog | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    setLoadError("");
    setCatalog(null);
    getFixedServiceCatalog(locale, serviceSlug)
      .then(setCatalog)
      .catch((error: Error) => setLoadError(error.message));
  }, [locale, serviceSlug]);

  const sameService = Boolean(catalog && cart && cart.service_id === catalog.service.id);
  const quantities = sameService && cart ? cart.quantities : {};
  const { preview, error: previewError } = useOrderPreview(locale, catalog?.service.id ?? null, quantities, false);

  function change(itemId: string, delta: number) {
    if (!catalog) return;
    const item = catalog.items.find((entry) => entry.id === itemId);
    if (!item) return;
    const next = nextQuantity(item, quantities[itemId] ?? 0, delta);
    setCartQuantity(catalog.service, itemId, next, (other) =>
      window.confirm(
        en
          ? `Your cart contains "${other}". One booking covers one service: empty the cart and start with this one?`
          : `Votre panier contient « ${other} ». Une réservation porte sur un seul service : vider le panier et commencer celui-ci ?`,
      ),
    );
  }

  if (loadError) {
    return (
      <section className="panel panel-clean">
        <p className="notice notice-error">{loadError}</p>
        <button className="ghost-button" onClick={() => navigate(`/${locale}/prix-fixe`)} type="button">
          {en ? "Back to the catalogue" : "Retour au catalogue"}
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

  const count = sameService ? cartCount(cart) : 0;

  return (
    <div className="stack stack-lg">
      <nav className="booking-breadcrumb">
        <Link to={`/${locale}/prix-fixe`}>{en ? "Fixed-price services" : "Services à prix fixe"}</Link>
        <span>›</span>
        <span>{catalog.service.category_name}</span>
      </nav>

      <div className="booking-layout">
        <section className="booking-card">
          <div className="booking-hero">
            <div className="booking-hero-media">
              <CatalogImage alt={catalog.service.name} icon={catalog.service.category_icon} size={40} url={catalog.service.image_url ?? catalog.items[0]?.image_url} />
            </div>
            <div>
              <h1 className="booking-title">{catalog.service.name}</h1>
              {catalog.service.description ? <p className="booking-subtitle">{catalog.service.description}</p> : null}
            </div>
          </div>
          <p className="booking-section-label">{en ? "Select the services you need" : "Sélectionnez les prestations souhaitées"}</p>

          <ul className="booking-items">
            {catalog.items.map((item) => (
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

          {catalog.service.pricing_note ? <p className="booking-note">{catalog.service.pricing_note}</p> : null}
        </section>

        <aside className="booking-side">
          <section className="booking-card booking-summary">
            <h2 className="booking-section-title">
              {en ? "Your cart" : "Votre panier"} {count > 0 ? <span className="booking-count">{count}</span> : null}
            </h2>
            {preview ? (
              <>
                <ul className="cart-lines">
                  {preview.lines.map((line) => (
                    <li key={line.service_item_id}>
                      <span>{line.quantity} × {line.name}</span>
                      <span>{money(line.line_total_cents, locale, preview.currency)}</span>
                    </li>
                  ))}
                </ul>
                <PriceSummary locale={locale} preview={preview} />
              </>
            ) : (
              <p className="booking-empty">{en ? "Use + to add services to your cart." : "Utilisez + pour ajouter des prestations au panier."}</p>
            )}
            {previewError ? <p className="notice notice-error">{previewError}</p> : null}
            <button className="primary-button booking-submit" disabled={!preview} onClick={() => navigate(`/${locale}/panier`)} type="button">
              {en ? "View cart and pay" : "Voir le panier et payer"}
            </button>
            <p className="booking-fineprint">
              {en
                ? "Fixed prices: you know the total before booking. Payment is held by Jobizy until the job is done."
                : "Prix fixes : vous connaissez le total avant de réserver. Le paiement est conservé par Jobizy jusqu'à la fin de la mission."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
