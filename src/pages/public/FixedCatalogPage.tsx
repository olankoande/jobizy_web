import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { cartCount, useCart } from "../../lib/cart";
import { CatalogImage, money } from "./FixedShared";

/** Marketplace des services a prix fixe : cartes avec image, filtrables par categorie. */
export function FixedCatalogPage() {
  const { locale, categories, services } = useApp();
  const en = locale === "en-CA";
  const cart = useCart();
  const [categoryId, setCategoryId] = useState("");
  const [query, setQuery] = useState("");

  const fixedServices = useMemo(
    () => services.filter((service) => service && service.pricing_mode === "fixed" && (service.items_count ?? 0) > 0),
    [services],
  );
  const fixedCategories = useMemo(
    () => categories.filter((category) => fixedServices.some((service) => service.category_id === category.id)),
    [categories, fixedServices],
  );
  const needle = query.trim().toLowerCase();
  const visible = fixedServices.filter(
    (service) =>
      (!categoryId || service.category_id === categoryId) &&
      (!needle || service.name.toLowerCase().includes(needle) || (service.description ?? "").toLowerCase().includes(needle)),
  );
  const count = cartCount(cart);

  return (
    <section className="stack stack-xl">
      <section className="panel panel-clean panel-hero-surface fixed-hero">
        <div>
          <p className="eyebrow">{en ? "Fixed prices" : "Prix fixes"}</p>
          <h1>{en ? "Book a service at a known price" : "Réservez un service à prix connu d'avance"}</h1>
          <p>
            {en
              ? "Pick your services, adjust quantities, pay securely. Available providers near you respond and you choose."
              : "Choisissez vos prestations, ajustez les quantités, payez en ligne. Les prestataires disponibles près de chez vous se manifestent et vous choisissez."}
          </p>
        </div>
        {count > 0 && cart ? (
          <Link className="primary-button" to={`/${locale}/panier`}>
            {en ? `Cart (${count})` : `Panier (${count})`} · {cart.service_name}
          </Link>
        ) : null}
      </section>

      <div className="fixed-toolbar">
        <div className="chip-row fixed-chips">
          <button className={categoryId === "" ? "chip chip-active" : "chip"} onClick={() => setCategoryId("")} type="button">
            {en ? "All" : "Tous"}
          </button>
          {fixedCategories.map((category) => (
            <button className={categoryId === category.id ? "chip chip-active" : "chip"} key={category.id} onClick={() => setCategoryId(category.id)} type="button">
              {category.name}
            </button>
          ))}
        </div>
        <input
          className="fixed-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder={en ? "Search: furniture, snow, car..." : "Rechercher : meubles, neige, auto..."}
          value={query}
        />
      </div>

      {visible.length === 0 ? (
        <section className="panel panel-clean">
          <p>{en ? "No fixed-price service available yet." : "Aucun service à prix fixe disponible pour le moment."}</p>
        </section>
      ) : (
        <div className="fixed-grid">
          {visible.map((service) => {
            const category = categories.find((entry) => entry.id === service.category_id);
            return (
              <Link className="fixed-card" key={service.id} to={`/${locale}/reserver/${service.slug}`}>
                <div className="fixed-card-media">
                  <CatalogImage alt={service.name} icon={category?.icon} size={44} url={service.image_url} />
                </div>
                <div className="fixed-card-body">
                  <span className="fixed-card-category">{category?.name}</span>
                  <strong>{service.name}</strong>
                  {service.description ? <p>{service.description}</p> : null}
                  <div className="fixed-card-foot">
                    <span>
                      {service.from_price_cents != null ? (en ? "From " : "À partir de ") + money(service.from_price_cents, locale) : ""}
                    </span>
                    <span className="fixed-card-cta">{en ? `${service.items_count} services ›` : `${service.items_count} prestations ›`}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
