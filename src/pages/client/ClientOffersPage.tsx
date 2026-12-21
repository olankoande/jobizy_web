import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppProvider";
import { AppIcon } from "../../app/AppIcon";
import { Avatar } from "../../components/Avatar";
import { getConversationMessages, getQuotes, rejectQuote, sendConversationMessage } from "../../lib/api";
import { uiLocale } from "../../lib/locale";
import type { Message, Quote } from "../../types";
import { EmptyState, statusLabel } from "../shared/Shared";

const CLOSED_QUOTE_STATUSES = new Set(["rejected", "withdrawn", "expired"]);

function formatMoney(cents?: number | null) {
  if (cents == null) return null;
  return new Intl.NumberFormat(uiLocale(), { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(cents / 100);
}

function formatDay(value?: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat(uiLocale(), { dateStyle: "medium" }).format(new Date(value));
}

function formatDateTime(value?: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat(uiLocale(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function quoteTone(status: string) {
  if (status === "accepted") return "status-chip-success";
  if (status === "rejected") return "status-chip-danger";
  if (status === "withdrawn" || status === "expired") return "status-chip-muted";
  return "status-chip-brand";
}

/**
 * Client view of every offer received on one request: full offer detail and
 * the conversation tied to that offer, side by side.
 * Route: /:locale/app/demandes/:requestId/offres?offre=<quoteId>
 */
export function ClientOffersPage() {
  const { session, locale, requests, chooseClientQuote } = useApp();
  const { requestId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const en = locale === "en-CA";
  const L = (fr: string, enText: string) => (en ? enText : fr);

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState("");
  const [busyQuoteId, setBusyQuoteId] = useState<string | null>(null);
  const streamRef = useRef<HTMLDivElement | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);

  const request = requests.find((item) => item.id === requestId) ?? null;

  useEffect(() => {
    if (!session || !requestId) return;
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    getQuotes(session, locale, requestId)
      .then((rows) => { if (!cancelled) setQuotes(rows); })
      .catch(() => { if (!cancelled) setLoadError(L("Impossible de charger les offres.", "Could not load the offers.")); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, locale, requestId]);

  // Open offers first, then closed ones; newest first inside each group.
  const sortedQuotes = useMemo(() => {
    return [...quotes].sort((a, b) => {
      const closedA = CLOSED_QUOTE_STATUSES.has(a.status) ? 1 : 0;
      const closedB = CLOSED_QUOTE_STATUSES.has(b.status) ? 1 : 0;
      if (closedA !== closedB) return closedA - closedB;
      return String(b.updated_at ?? b.created_at ?? "").localeCompare(String(a.updated_at ?? a.created_at ?? ""));
    });
  }, [quotes]);

  const requestedQuoteId = searchParams.get("offre") ?? "";
  const selectedQuote = sortedQuotes.find((quote) => quote.id === requestedQuoteId) ?? sortedQuotes[0] ?? null;
  const conversationId = selectedQuote?.conversation_id ?? "";

  function selectQuote(quoteId: string) {
    const next = new URLSearchParams(searchParams);
    next.set("offre", quoteId);
    setSearchParams(next, { replace: true });
    setActionError("");
    setDraft("");
    // On phones the list sits above the detail: bring the chosen offer into view.
    if (window.matchMedia("(max-width: 760px)").matches) {
      window.requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }

  useEffect(() => {
    if (!session || !conversationId) { setMessages([]); return; }
    let cancelled = false;
    setMessagesLoading(true);
    getConversationMessages(session, locale, conversationId)
      .then((rows) => {
        if (cancelled) return;
        setMessages(rows);
        // The API marks the thread as read when it is opened.
        setQuotes((current) => current.map((quote) => quote.conversation_id === conversationId ? { ...quote, unread_count: 0 } : quote));
      })
      .catch(() => { if (!cancelled) setMessages([]); })
      .finally(() => { if (!cancelled) setMessagesLoading(false); });
    return () => { cancelled = true; };
  }, [session, locale, conversationId]);

  useEffect(() => {
    if (streamRef.current) streamRef.current.scrollTop = streamRef.current.scrollHeight;
  }, [messages]);

  const requestStatus = request?.status ?? selectedQuote?.request_status ?? quotes[0]?.request_status ?? null;
  const requestTitle = request?.title ?? quotes[0]?.request_title ?? L("Demande", "Request");
  const requestClosed = requestStatus === "cancelled" || requestStatus === "closed" || requestStatus === "expired";
  const isAwarded = requestStatus === "awarded" || quotes.some((quote) => quote.status === "accepted");
  const canDecide = Boolean(selectedQuote && !isAwarded && !requestClosed && selectedQuote.status === "sent");
  const canWrite = Boolean(conversationId && requestStatus !== "cancelled");

  async function handleDecline(quote: Quote) {
    if (!session) return;
    if (!window.confirm(L("Refuser cette offre ? Le prestataire en sera informé.", "Decline this offer? The provider will be notified."))) return;
    setBusyQuoteId(quote.id);
    setActionError("");
    try {
      await rejectQuote(session, locale, quote.id);
      setQuotes((current) => current.map((item) => item.id === quote.id ? { ...item, status: "rejected" } : item));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : L("Impossible de refuser l'offre.", "Could not decline the offer."));
    } finally {
      setBusyQuoteId(null);
    }
  }

  async function handleChoose(quote: Quote) {
    if (!window.confirm(L("Choisir ce prestataire ? Cela créera une mission et refusera les autres offres.", "Choose this provider? This will create a mission and decline all other offers."))) return;
    setBusyQuoteId(quote.id);
    setActionError("");
    try {
      await chooseClientQuote(requestId, quote.id);
      navigate(`/${locale}/app/missions`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : L("Impossible d'accepter l'offre.", "Could not accept the offer."));
    } finally {
      setBusyQuoteId(null);
    }
  }

  async function handleSend(event: React.FormEvent) {
    event.preventDefault();
    if (!session || !conversationId || !draft.trim() || sending) return;
    setSending(true);
    setActionError("");
    try {
      await sendConversationMessage(session, locale, conversationId, { body: draft.trim() });
      setDraft("");
      setMessages(await getConversationMessages(session, locale, conversationId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : L("Message non envoyé.", "Message not sent."));
    } finally {
      setSending(false);
    }
  }

  const providerName = (quote: Quote) => quote.business_name || quote.display_name || L("Prestataire", "Provider");

  return (
    <div className="offers-page">
      <div className="offers-page-head">
        <Link className="ghost-button compact-button" to={`/${locale}/app/demandes`}>
          <AppIcon name="arrow-left" size={14} /> {L("Mes demandes", "My requests")}
        </Link>
        <div>
          <p className="eyebrow">{L("Offres et conversations", "Offers and conversations")}</p>
          <h2 style={{ margin: 0 }}>{requestTitle}</h2>
        </div>
        {requestStatus ? <span className="status-chip">{statusLabel(locale, requestStatus)}</span> : null}
      </div>

      {loadError ? <p className="notice notice-error">{loadError}</p> : null}

      {loading ? (
        <div className="skeleton-card">
          <div className="skeleton-line" style={{ width: "50%" }} />
          <div className="skeleton-line" style={{ width: "90%" }} />
        </div>
      ) : sortedQuotes.length === 0 ? (
        <EmptyState
          title={L("Aucune offre reçue pour le moment.", "No offers received yet.")}
          body={L("Vous serez averti dès qu'un prestataire vous enverra une offre.", "You will be notified as soon as a provider sends you an offer.")}
        />
      ) : (
        <section className="messages-shell offers-shell">
          <aside className="messages-sidebar" aria-label={L("Offres reçues", "Offers received")}>
            <div className="section-head">
              <div>
                <p className="eyebrow">{L("Offres reçues", "Offers received")}</p>
                <h3 style={{ margin: 0 }}>{sortedQuotes.length} {en ? (sortedQuotes.length > 1 ? "offers" : "offer") : (sortedQuotes.length > 1 ? "offres" : "offre")}</h3>
              </div>
            </div>
            <div className="messages-thread-list">
              {sortedQuotes.map((quote) => {
                const unread = Number(quote.unread_count ?? 0);
                return (
                  <button
                    className={quote.id === selectedQuote?.id ? "conversation-card conversation-card-active" : "conversation-card"}
                    key={quote.id}
                    onClick={() => selectQuote(quote.id)}
                    type="button"
                  >
                    <Avatar name={providerName(quote)} size={44} radius="14px" />
                    <div className="conversation-copy">
                      <strong>{providerName(quote)}</strong>
                      <p>
                        {formatMoney(quote.estimated_price_cents) ?? L("Prix à discuter", "Price to discuss")}
                        {" · "}
                        <span className={`status-chip ${quoteTone(quote.status)}`} style={{ fontSize: "0.7rem" }}>{statusLabel(locale, quote.status)}</span>
                      </p>
                      {unread > 0 ? (
                        <span className="offers-unread">{unread} {en ? `unread message${unread > 1 ? "s" : ""}` : `message${unread > 1 ? "s" : ""} non lu${unread > 1 ? "s" : ""}`}</span>
                      ) : (
                        <span>{formatDateTime(quote.last_message_at ?? quote.updated_at ?? quote.created_at)}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {selectedQuote ? (
            <section className="messages-panel offers-panel" ref={detailRef}>
              <article className="offer-detail" aria-label={L("Détail de l'offre", "Offer details")}>
                <div className="messages-header">
                  <div>
                    <p className="eyebrow">{L("Offre de", "Offer from")}</p>
                    <strong style={{ fontSize: "1.1rem" }}>{providerName(selectedQuote)}</strong>
                    {selectedQuote.rating_avg != null && Number(selectedQuote.rating_avg) > 0 ? (
                      <p style={{ margin: "0.15rem 0 0", color: "#b45309", fontSize: "0.85rem" }}>
                        ★ {Number(selectedQuote.rating_avg).toFixed(1)}
                        {selectedQuote.rating_count ? ` (${selectedQuote.rating_count} ${en ? (selectedQuote.rating_count > 1 ? "reviews" : "review") : "avis"})` : ""}
                      </p>
                    ) : (
                      <p style={{ margin: "0.15rem 0 0", color: "var(--muted)", fontSize: "0.85rem" }}>{L("Pas encore d'avis", "No reviews yet")}</p>
                    )}
                  </div>
                  <span className={`status-chip ${quoteTone(selectedQuote.status)}`}>{statusLabel(locale, selectedQuote.status)}</span>
                </div>

                <dl className="offer-facts">
                  <div>
                    <dt>{L("Prix proposé", "Quoted price")}</dt>
                    <dd><strong>{formatMoney(selectedQuote.estimated_price_cents) ?? L("À discuter", "To discuss")}</strong></dd>
                  </div>
                  <div>
                    <dt>{L("Date proposée", "Proposed date")}</dt>
                    <dd>{formatDay(selectedQuote.proposed_date) ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>{L("Plage horaire", "Time window")}</dt>
                    <dd>{selectedQuote.proposed_time_window || "—"}</dd>
                  </div>
                  <div>
                    <dt>{L("Délai", "Lead time")}</dt>
                    <dd>{selectedQuote.delay_days != null ? (en ? `${selectedQuote.delay_days} day${selectedQuote.delay_days > 1 ? "s" : ""}` : `${selectedQuote.delay_days} jour${selectedQuote.delay_days > 1 ? "s" : ""}`) : "—"}</dd>
                  </div>
                  <div>
                    <dt>{L("Reçue le", "Received on")}</dt>
                    <dd>{formatDateTime(selectedQuote.submitted_at ?? selectedQuote.created_at) || "—"}</dd>
                  </div>
                </dl>

                <div className="offer-message">
                  <p className="eyebrow">{L("Message du prestataire", "Provider's message")}</p>
                  <p>{selectedQuote.message || "—"}</p>
                </div>

                {actionError ? <p className="notice notice-error">{actionError}</p> : null}

                {canDecide ? (
                  <div className="offer-actions">
                    <button
                      className="ghost-button compact-button"
                      disabled={busyQuoteId === selectedQuote.id}
                      onClick={() => void handleDecline(selectedQuote)}
                      style={{ color: "#dc2626", borderColor: "#fca5a5" }}
                      type="button"
                    >
                      {L("Refuser", "Decline")}
                    </button>
                    <button
                      className="primary-button compact-button"
                      disabled={busyQuoteId === selectedQuote.id}
                      onClick={() => void handleChoose(selectedQuote)}
                      type="button"
                    >
                      {busyQuoteId === selectedQuote.id ? "…" : L("Choisir ce prestataire →", "Choose this provider →")}
                    </button>
                  </div>
                ) : selectedQuote.status === "accepted" ? (
                  <div className="offer-actions">
                    <button className="primary-button compact-button" onClick={() => navigate(`/${locale}/app/missions`)} type="button">
                      {L("Voir la mission →", "View mission →")}
                    </button>
                  </div>
                ) : null}
              </article>

              <div className="offer-conversation">
                <p className="eyebrow">{L("Conversation liée à cette offre", "Conversation about this offer")}</p>
                <div className="message-stream" ref={streamRef}>
                  {!conversationId ? (
                    <EmptyState title={L("Aucune conversation pour cette offre.", "No conversation for this offer.")} />
                  ) : messagesLoading && messages.length === 0 ? (
                    <div className="skeleton-line" style={{ width: "60%" }} />
                  ) : messages.length === 0 ? (
                    <EmptyState title={L("Aucun message pour le moment.", "No message yet.")} />
                  ) : (
                    messages.map((message) => {
                      if (message.message_type === "system") {
                        return (
                          <p className="offer-system-message" key={message.id}>
                            {/^offre envoy/i.test(message.body ?? "") ? L("Offre envoyée", "Offer sent") : message.body}
                            {" · "}{formatDateTime(message.created_at)}
                          </p>
                        );
                      }
                      const mine = Boolean(session && message.sender_user_id === session.user.id);
                      return (
                        <article className={mine ? "message-bubble message-bubble-mine" : "message-bubble"} key={message.id}>
                          <strong>{mine ? L("Vous", "You") : providerName(selectedQuote)}</strong>
                          <p>{message.body || "—"}</p>
                          <span>{formatDateTime(message.created_at)}</span>
                        </article>
                      );
                    })
                  )}
                </div>

                {canWrite ? (
                  <form className="message-composer" onSubmit={(event) => void handleSend(event)}>
                    <label className="field field-wide">
                      <span>{L("Répondre au prestataire", "Reply to the provider")}</span>
                      <textarea
                        onChange={(event) => setDraft(event.target.value)}
                        placeholder={L("Posez une question sur l'offre, le prix ou la date…", "Ask about the offer, the price or the date…")}
                        value={draft}
                      />
                    </label>
                    <button className="primary-button" disabled={sending || !draft.trim()} type="submit">
                      {sending ? "…" : L("Envoyer", "Send")}
                    </button>
                  </form>
                ) : conversationId ? (
                  <p className="offer-system-message">{L("Cette demande est annulée : la conversation est en lecture seule.", "This request was cancelled: the conversation is read-only.")}</p>
                ) : null}
              </div>
            </section>
          ) : null}
        </section>
      )}
    </div>
  );
}
