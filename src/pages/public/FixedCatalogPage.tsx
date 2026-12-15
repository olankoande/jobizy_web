import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon } from "../../app/AppIcon";
import { cartCount, useCart } from "../../lib/cart";
import { ServiceCard, useFavorites } from "./FixedShared";

type PriceRange = "" | "lt50" | "50to100" | "gt100";
type SortKey = "" | "price-asc" | "price-desc" | "name";

/** Marketplace des services a prix fixe : recherche, filtres et cartes avec photo. */
export function FixedCatalogPage() {
  const navigate = useNavigate();
  const { locale, categories, services } = useApp();
  const en = locale === "en-CA";
  const L = (fr: string, enText: string) => (en ? enText : fr);
  const cart = useCart();
  const { favorites, toggle } = useFavorites();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryId = searchParams.get("categorie") ?? "";
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [price, setPrice] = useState<PriceRange>("");
  const [sort, setSort] = useState<SortKey>("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const fixedServices = useMemo(
    () => services.filter((service) => service && service.pricing_mode === "fixed" && (service.items_count ?? 0) > 0),
    [services],
  );
  const fixedCategories = useMemo(
    () => categories.filter((category) => fixedServices.some((service) => service.category_id === category.id)),
    [categories, fixedServices],
  );

  function setCategory(id: string) {
    if (id) searchParams.set("categorie", id); else searchParams.delete("categorie");
    setSearchParams(searchParams, { replace: true });
  }

  const needle = query.trim().toLowerCase();
  const visible = fixedServices
    .filter((service) => {
      const cents = service.from_price_cents ?? 0;
      return (
        (!categoryId || service.category_id === categoryId) &&
        (!onlyFavorites || favorites.includes(service.id)) &&
        (!needle || service.name.toLowerCase().includes(needle) || (service.description ?? "").toLowerCase().includes(needle)) &&
        (price === "" || (price === "lt50" && cents < 5000) || (price === "50to100" && cents >= 5000 && cents <= 10000) || (price === "gt100" && cents > 10000))
      );
    })
    .sort((a, b) => {
      if (sort === "price-asc") return (a.from_price_cents ?? 0) - (b.from_price_cents ?? 0);
      if (sort === "price-desc") return (b.from_price_cents ?? 0) - (a.from_price_cents ?? 0);
      if (sort === "name") return a.name.localeCompare(b.name);
      return 0;
    });
  const count = cartCount(cart);

  return (
    <section className="stack stack-lg catalog-page">
      <header className="page-title page-title-accent">
        <h1>{L("Services à prix fixes", "Fixed-price services")}</h1>
        <p>{L("Des services prêts à l'emploi, avec un prix clair et payé en ligne en toute sécurité.", "Ready-to-book services with a clear price, paid securely online.")}</p>
        {count > 0 && cart ? (
          <Link className="catalog-cart-link" to={`/${locale}/panier`}>
            <AppIcon className="button-icon" name="cart" />
            {L(`Panier (${count})`, `Cart (${count})`)} · {cart.service_name}
          </Link>
        ) : null}
      </header>

      <form className="catalog-search" onSubmit={(event) => event.preventDefault()} role="search">
        <AppIcon className="button-icon" name="search" />
        <input
          aria-label={L("Rechercher un service", "Search a service")}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={L("Rechercher un service (ex. montage de meubles, déneigement, PC...)", "Search a service (e.g. furniture assembly, snow removal, PC...)")}
          value={query}
        />
        <button aria-label={L("Rechercher", "Search")} type="submit"><AppIcon name="search" /></button>
      </form>

      <div className="catalog-filters">
        <label className="filter-select">
          <span className="sr-only">{L("Catégorie", "Category")}</span>
          <select onChange={(event) => setCategory(event.target.value)} value={categoryId}>
            <option value="">{L("Catégorie", "Category")}</option>
            {fixedCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="filter-select">
          <span className="sr-only">{L("Prix", "Price")}</span>
          <select onChange={(event) => setPrice(event.target.value as PriceRange)} value={price}>
            <option value="">{L("Prix", "Price")}</option>
            <option value="lt50">{L("Moins de 50 $", "Under $50")}</option>
            <option value="50to100">{L("50 $ à 100 $", "$50 to $100")}</option>
            <option value="gt100">{L("Plus de 100 $", "Over $100")}</option>
          </select>
        </label>
        <label className="filter-select">
          <span className="sr-only">{L("Trier", "Sort")}</span>
          <select onChange={(event) => setSort(event.target.value as SortKey)} value={sort}>
            <option value="">{L("Trier", "Sort")}</option>
            <option value="price-asc">{L("Prix croissant", "Price: low to high")}</option>
            <option value="price-desc">{L("Prix décroissant", "Price: high to low")}</option>
            <option value="name">{L("Nom (A-Z)", "Name (A-Z)")}</option>
          </select>
        </label>
        <button aria-pressed={onlyFavorites} className={onlyFavorites ? "filter-toggle filter-toggle-on" : "filter-toggle"} onClick={() => setOnlyFavorites((value) => !value)} type="button">
          <AppIcon className="button-icon" name="heart" /> {L("Favoris", "Favourites")}
        </button>
        {categoryId || price || sort || onlyFavorites || query ? (
          <button className="text-link-button" onClick={() => { setCategory(""); setPrice(""); setSort(""); setOnlyFavorites(false); setQuery(""); }} type="button">
            {L("Réinitialiser", "Reset")}
          </button>
        ) : null}
      </div>

      <div className="chip-row catalog-chips">
        <button className={categoryId === "" ? "chip chip-active" : "chip"} onClick={() => setCategory("")} type="button">{L("Tous", "All")}</button>
        {fixedCategories.map((category) => (
          <button className={categoryId === category.id ? "chip chip-active" : "chip"} key={category.id} onClick={() => setCategory(category.id)} type="button">
            {category.name}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <section className="catalog-empty">
          <strong>{fixedServices.length === 0 ? L("Aucun service à prix fixe disponible pour le moment.", "No fixed-price service available yet.") : L("Aucun service ne correspond à ces filtres.", "No service matches these filters.")}</strong>
          <p>{L("Vous ne trouvez pas ? Publiez une demande sur mesure et recevez des offres.", "Can't find it? Post a custom request and receive offers.")}</p>
          <button className="outline-button" onClick={() => navigate(`/${locale}/app/demandes?nouvelle=1`)} type="button">{L("Publier une demande", "Post a request")}</button>
        </section>
      ) : (
        <div className="svc-grid">
          {visible.map((service) => {
            const category = categories.find((entry) => entry.id === service.category_id);
            return (
              <ServiceCard
                categoryIcon={category?.icon}
                categoryName={category?.name}
                favorite={favorites.includes(service.id)}
                key={service.id}
                locale={locale}
                onOpen={() => navigate(`/${locale}/reserver/${service.slug}`)}
                onToggleFavorite={() => toggle(service.id)}
                service={service}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
