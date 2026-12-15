import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon } from "../../app/AppIcon";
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
  const [tab, setTab] = useState<"included" | "description" | "faq">("included");
  const [mainImage, setMainImage] = useState<string | null>(null);
  const itemsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoadError("");
    setCatalog(null);
    getFixedServiceCatalog(locale, serviceSlug)
      .then((result) => { setCatalog(result); setMainImage(null); })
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
  const L = (fr: string, enText: string) => (en ? enText : fr);
  const fromPrice = Math.min(...catalog.items.map((item) => item.unit_price_cents));
  const gallery = [catalog.service.image_url, ...catalog.items.map((item) => item.image_url)]
    .filter((url, index, list): url is string => Boolean(url) && list.indexOf(url) === index)
    .slice(0, 5);
  const shownImage = mainImage ?? gallery[0] ?? null;

  function startOrder() {
    setTab("included");
    window.setTimeout(() => itemsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  const faq = [
    {
      q: L("Comment fonctionne le prix fixe ?", "How does the fixed price work?"),
      a: L("Vous choisissez les prestations et les quantités : le total est calculé avant le paiement, sans surprise.", "You pick the services and quantities: the total is calculated before payment, with no surprise."),
    },
    {
      q: L("Quand suis-je débité ?", "When am I charged?"),
      a: L("Le paiement est sécurisé par Stripe et conservé par Jobizy jusqu'à la fin de la mission.", "Payment is secured by Stripe and held by Jobizy until the job is done."),
    },
    {
      q: L("Qui réalise le service ?", "Who does the job?"),
      a: L("Les prestataires vérifiés disponibles près de chez vous se manifestent, puis vous choisissez celui qui vous convient.", "Available verified providers near you respond, then you choose the one you prefer."),
    },
  ];

  return (
    <div className="stack stack-lg service-detail">
      <nav className="booking-breadcrumb">
        <Link to={`/${locale}/prix-fixe`}><AppIcon className="button-icon" name="arrow-left" /> {L("Services", "Services")}</Link>
        <span>›</span>
        {catalog.service.category_name ? (
          <>
            <Link to={`/${locale}/prix-fixe?categorie=${catalog.service.category_id}`}>{catalog.service.category_name}</Link>
            <span>›</span>
          </>
        ) : null}
        <span>{catalog.service.name}</span>
      </nav>

      <section className="sd-top">
        <div className="sd-gallery">
          <div className="sd-main-image">
            <CatalogImage alt={catalog.service.name} icon={catalog.service.category_icon} size={64} url={shownImage} />
          </div>
          {gallery.length > 1 ? (
            <div className="sd-thumbs">
              {gallery.map((url) => (
                <button aria-label={L("Voir l'image", "View image")} className={url === shownImage ? "sd-thumb sd-thumb-active" : "sd-thumb"} key={url} onClick={() => setMainImage(url)} type="button">
                  <CatalogImage alt="" icon={catalog.service.category_icon} size={20} url={url} />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="sd-info">
          <h1>{catalog.service.name}</h1>
          <p className="sd-price"><small>{L("Dès", "From")}</small> {money(fromPrice, locale)}</p>
          <ul className="sd-meta">
            <li><AppIcon className="button-icon" name="tag" /> {L("Prix fixe garanti", "Guaranteed fixed price")}</li>
            <li><AppIcon className="button-icon" name="requests" /> {catalog.items.length} {L("prestations au choix", "options to choose from")}</li>
            {catalog.service.urgent_allowed ? <li><AppIcon className="button-icon" name="bolt" /> {L("Urgence possible", "Urgent available")}</li> : null}
          </ul>
          <div className="sd-provider">
            <span className="sd-provider-icon"><AppIcon name="shield" /></span>
            <div>
              <strong>{L("Prestataire vérifié près de chez vous", "Verified provider near you")}</strong>
              <small>{L("Vous choisissez parmi les prestataires disponibles", "You choose among available providers")}</small>
            </div>
          </div>
          <button className="primary-button sd-cta" onClick={startOrder} type="button">
            <AppIcon className="button-icon" name="cart" /> {L("Commander ce service", "Order this service")}
          </button>
          {count > 0 ? (
            <button className="outline-button sd-cta" onClick={() => navigate(`/${locale}/panier`)} type="button">
              {L(`Voir le panier (${count})`, `View cart (${count})`)}
            </button>
          ) : (
            <button className="outline-button sd-cta" onClick={() => navigate(`/${locale}/app/demandes?nouvelle=1`)} type="button">
              <AppIcon className="button-icon" name="messages" /> {L("Besoin sur mesure ? Demander un devis", "Custom need? Request a quote")}
            </button>
          )}
        </div>
      </section>

      <div className="booking-layout" ref={itemsRef}>
        <section className="booking-card">
          <div className="sd-tabs" role="tablist">
            <button aria-selected={tab === "included"} className={tab === "included" ? "sd-tab sd-tab-active" : "sd-tab"} onClick={() => setTab("included")} role="tab" type="button">{L("Ce qui est inclus", "What's included")}</button>
            <button aria-selected={tab === "description"} className={tab === "description" ? "sd-tab sd-tab-active" : "sd-tab"} onClick={() => setTab("description")} role="tab" type="button">Description</button>
            <button aria-selected={tab === "faq"} className={tab === "faq" ? "sd-tab sd-tab-active" : "sd-tab"} onClick={() => setTab("faq")} role="tab" type="button">FAQ</button>
          </div>

          {tab === "included" ? (
            <>
              <p className="booking-section-label">{L("Sélectionnez les prestations souhaitées", "Select the services you need")}</p>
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
            </>
          ) : null}

          {tab === "description" ? (
            <div className="sd-description">
              <p>{catalog.service.description || L("Service réalisé par un prestataire vérifié, au prix affiché.", "Service performed by a verified provider, at the listed price.")}</p>
              <ul className="check-list">
                {catalog.items.slice(0, 6).map((item) => <li key={item.id}><AppIcon name="check" />{item.name}</li>)}
              </ul>
            </div>
          ) : null}

          {tab === "faq" ? (
            <div className="sd-faq">
              {faq.map((entry) => (
                <details key={entry.q}>
                  <summary>{entry.q}</summary>
                  <p>{entry.a}</p>
                </details>
              ))}
            </div>
          ) : null}
        </section>

        <aside className="booking-side">
          <section className="booking-card booking-summary">
            <h2 className="booking-section-title">
              {L("Votre panier", "Your cart")} {count > 0 ? <span className="booking-count">{count}</span> : null}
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
              <p className="booking-empty">{L("Utilisez + pour ajouter des prestations au panier.", "Use + to add services to your cart.")}</p>
            )}
            {previewError ? <p className="notice notice-error">{previewError}</p> : null}
            <button className="primary-button booking-submit" disabled={!preview} onClick={() => navigate(`/${locale}/panier`)} type="button">
              {L("Voir le panier et payer", "View cart and pay")}
            </button>
            <p className="booking-fineprint">
              {L(
                "Prix fixes : vous connaissez le total avant de réserver. Le paiement est conservé par Jobizy jusqu'à la fin de la mission.",
                "Fixed prices: you know the total before booking. Payment is held by Jobizy until the job is done.",
              )}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
