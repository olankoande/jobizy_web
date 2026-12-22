import type { Locale } from "../types";

/**
 * Messages d'erreur du backend traduits dans la langue de l'interface.
 * Le backend renvoie un code stable et un message parfois en français, parfois
 * en anglais : on affiche toujours la version qui correspond à la langue choisie.
 */
const API_ERROR_MESSAGES: Record<string, [fr: string, en: string]> = {
  UNAUTHENTICATED: ["Identifiants invalides ou session expirée.", "Invalid credentials or expired session."],
  FORBIDDEN: ["Accès refusé.", "Access denied."],
  ACCOUNT_SUSPENDED: ["Ce compte est suspendu.", "This account is suspended."],
  EMAIL_ALREADY_EXISTS: ["Un compte existe déjà avec cette adresse courriel.", "An account already exists with this email address."],
  GOOGLE_SIGN_IN_REQUIRED: ["Utilisez la connexion Google pour ce compte.", "Use Google sign-in for this account."],
  GOOGLE_AUTH_NOT_CONFIGURED: ["La connexion Google n'est pas disponible pour le moment.", "Google sign-in is not available right now."],
  INVALID_GOOGLE_CREDENTIAL: ["La connexion Google a échoué. Réessayez.", "Google sign-in failed. Please try again."],
  INVALID_GOOGLE_AUDIENCE: ["La connexion Google a échoué. Réessayez.", "Google sign-in failed. Please try again."],
  INVALID_GOOGLE_ISSUER: ["La connexion Google a échoué. Réessayez.", "Google sign-in failed. Please try again."],
  INVALID_GOOGLE_PROFILE: ["Votre profil Google est incomplet ou non vérifié.", "Your Google profile is incomplete or not verified."],
  INVALID_REFERRAL_CODE: ["Code de parrainage invalide.", "Invalid referral code."],
  USER_NOT_FOUND: ["Utilisateur introuvable.", "User not found."],
  PROFILE_NOT_FOUND: ["Profil introuvable.", "Profile not found."],

  CATEGORY_NOT_FOUND: ["Catégorie introuvable.", "Category not found."],
  SERVICE_NOT_FOUND: ["Service introuvable.", "Service not found."],
  SERVICE_INVALID: ["Ce service n'est pas disponible.", "This service is not available."],
  SERVICE_NOT_FIXED_PRICE: ["Ce service fonctionne sur devis.", "This service works on a quote basis."],
  SERVICE_ITEM_NOT_FOUND: ["Prestation introuvable.", "Service option not found."],
  SERVICE_ITEM_INVALID: ["Une prestation n'est plus disponible.", "One of the options is no longer available."],
  SERVICE_ITEM_QUANTITY_INVALID: ["Quantité invalide pour une prestation.", "Invalid quantity for one of the options."],
  ITEM_NOT_FOUND: ["Élément introuvable.", "Item not found."],
  MEDIA_NOT_FOUND: ["Image introuvable.", "Image not found."],
  MEDIA_TOO_LARGE: ["Image vide ou trop lourde (5 Mo maximum).", "Image is empty or too large (5 MB maximum)."],
  ZONE_INVALID: ["Cette zone n'est pas disponible.", "This area is not available."],
  DATE_IN_PAST: ["Choisissez une date à venir.", "Choose a future date."],

  FIXED_ORDERS_DISABLED: ["Les réservations à prix fixe sont désactivées.", "Fixed-price bookings are disabled."],
  ORDER_EMPTY: ["Ajoutez au moins une prestation.", "Add at least one option."],
  ORDER_NOT_PAYABLE: ["Cette commande n'attend pas de paiement.", "This order is not awaiting payment."],
  ORDER_PAYMENT_REQUIRED: ["Paiement non confirmé.", "Payment not confirmed."],
  CHECKOUT_FAILED: ["Le paiement n'a pas pu être préparé. Réessayez.", "Payment could not be prepared. Please try again."],
  CHECKOUT_EXPIRED: ["La session de paiement a expiré. Refaites la réservation.", "The payment session expired. Please book again."],
  PAYMENT_NOT_FOUND: ["Aucun paiement trouvé.", "No payment found."],
  PUBLICATION_FREE: ["La publication de cette demande est gratuite.", "Posting this request is free."],
  PUBLICATION_PAYMENT_REQUIRED: ["Paiement non confirmé.", "Payment not confirmed."],
  REQUEST_PUBLICATION_PAYMENT_REQUIRED: ["Le paiement doit être confirmé avant la publication.", "Payment must be confirmed before publishing."],

  REQUEST_NOT_FOUND: ["Demande introuvable.", "Request not found."],
  REQUEST_FORBIDDEN: ["Accès refusé à cette demande.", "Access to this request is denied."],
  REQUEST_CANCELLED: ["Cette demande a été annulée, les messages ne sont plus acceptés.", "This request was cancelled; messages are no longer accepted."],
  REQUEST_NOT_CANCELLABLE: ["Seules les demandes publiées peuvent être annulées.", "Only published requests can be cancelled."],
  REQUEST_NOT_DELETABLE: ["Seules les demandes en brouillon peuvent être supprimées.", "Only draft requests can be deleted."],
  REQUEST_NOT_EDITABLE: ["Seules les demandes en brouillon ou publiées peuvent être modifiées.", "Only draft or published requests can be edited."],
  REQUEST_NOT_OPEN: ["Cette demande n'accepte plus d'offres.", "This request is no longer accepting quotes."],
  REQUEST_NOT_PUBLISHABLE: ["Cette demande ne peut pas être publiée.", "This request cannot be published."],

  QUOTE_NOT_FOUND: ["Offre introuvable.", "Quote not found."],
  QUOTE_ALREADY_EXISTS: ["Une offre existe déjà pour cette demande.", "A quote already exists for this request."],
  QUOTE_NOT_AWARDABLE: ["Cette offre a été retirée.", "This quote was withdrawn."],
  QUOTE_NOT_EDITABLE: ["Cette offre ne peut plus être modifiée.", "This quote can no longer be edited."],
  QUOTE_NOT_WITHDRAWABLE: ["Seules les offres en attente peuvent être retirées.", "Only pending quotes can be withdrawn."],

  MISSION_NOT_FOUND: ["Mission introuvable.", "Job not found."],
  MISSION_FORBIDDEN: ["Accès refusé à cette mission.", "Access to this job is denied."],
  MISSION_ALREADY_EXISTS: ["Une mission existe déjà pour cette demande.", "A job already exists for this request."],
  MISSION_INVALID_TRANSITION: ["La mission doit être en cours pour être terminée.", "The job must be in progress to be completed."],
  MISSION_NOT_COMPLETED: ["La mission doit être terminée avant le versement.", "The job must be completed before payout."],
  MISSION_NOT_REVIEWABLE: ["La mission doit être terminée.", "The job must be completed."],
  REVIEW_ALREADY_EXISTS: ["Un avis existe déjà pour cette mission.", "A review already exists for this job."],
  REVIEW_FORBIDDEN: ["Vous ne participez pas à cette mission.", "You are not part of this job."],
  REVIEW_MISSING_TARGET: ["Le client doit cibler le prestataire.", "The client must review the provider."],

  CONVERSATION_NOT_FOUND: ["Conversation introuvable.", "Conversation not found."],
  CONVERSATION_FORBIDDEN: ["Accès refusé à cette conversation.", "Access to this conversation is denied."],
  MESSAGE_NOT_FOUND: ["Message introuvable.", "Message not found."],
  MESSAGE_FORBIDDEN: ["Accès refusé à ce message.", "Access to this message is denied."],
  DISPUTE_NOT_FOUND: ["Litige introuvable.", "Dispute not found."],
  DISPUTE_FORBIDDEN: ["Accès refusé à ce litige.", "Access to this dispute is denied."],
  DISPUTE_CONTEXT_REQUIRED: ["Un litige doit être rattaché à une mission ou une demande.", "A dispute must be linked to a job or a request."],
  NOTIFICATION_PREFERENCES_NOT_FOUND: ["Préférences introuvables.", "Preferences not found."],
  PUSH_NOT_CONFIGURED: ["Les notifications push ne sont pas configurées.", "Push notifications are not configured."],

  NO_PROVIDER_PROFILE: ["Un profil prestataire est requis pour s'abonner.", "A provider profile is required to subscribe."],
  PROVIDER_PROFILE_NOT_FOUND: ["Profil prestataire introuvable.", "Provider profile not found."],
  PROVIDER_NOT_ELIGIBLE: ["Le profil prestataire ne peut pas être modifié dans son état actuel.", "The provider profile cannot be edited in its current state."],
  PROVIDER_NOT_ACTIVE: ["Le profil prestataire doit être actif pour répondre.", "Your provider profile must be active to reply."],
  PROVIDER_ROLE_NOT_ACTIVE: ["Le rôle prestataire n'est pas activé.", "The provider role is not enabled."],
  PROVIDER_PROFILE_INCOMPLETE: ["Complétez le nom public, le nom de l'entreprise et la description.", "Complete your public name, business name and description."],
  PROVIDER_SERVICES_MISSING: ["Ajoutez au moins un service pour activer votre profil.", "Add at least one service to activate your profile."],
  PROVIDER_ZONES_MISSING: ["Ajoutez au moins une zone d'intervention.", "Add at least one service area."],
  PROVIDER_AVAILABILITIES_MISSING: ["Ajoutez au moins un créneau de disponibilité.", "Add at least one availability slot."],
  PROVIDER_SERVICE_EXISTS: ["Ce service est déjà ajouté.", "This service is already added."],
  PROVIDER_SERVICE_NOT_FOUND: ["Service du prestataire introuvable.", "Provider service not found."],
  PROVIDER_ZONE_EXISTS: ["Cette zone est déjà ajoutée.", "This area is already added."],
  PROVIDER_ZONE_NOT_FOUND: ["Zone du prestataire introuvable.", "Provider area not found."],
  AVAILABILITY_EXISTS: ["Un créneau actif existe déjà pour ce jour.", "An active slot already exists for this day."],
  AVAILABILITY_INVALID_TIME_RANGE: ["L'heure de début doit précéder l'heure de fin.", "Start time must be before end time."],
  AVAILABILITY_NOT_FOUND: ["Disponibilité introuvable.", "Availability not found."],
  PAYOUT_NOT_PENDING: ["Aucun versement en attente pour cette mission.", "No pending payout for this job."],
  PAYOUTS_REQUIRED: ["Activez vos versements avant d'accepter une commande.", "Set up your payouts before accepting an order."],
  STRIPE_CONNECT_PLATFORM_SETUP: [
    "Les versements ne sont pas encore ouverts : l'équipe Jobizy doit terminer leur configuration. Vous n'avez rien à faire, réessayez plus tard.",
    "Payouts are not open yet: the Jobizy team still has to finish setting them up. Nothing to do on your side, please try again later.",
  ],
  STRIPE_CONNECT_FAILED: ["La configuration des versements a échoué. Réessayez.", "Payout setup failed. Please try again."],

  PLAN_ID_REQUIRED: ["Choisissez un plan.", "Choose a plan."],
  PLAN_NOT_FOUND: ["Plan introuvable.", "Plan not found."],
  PLAN_NOT_CONFIGURED: ["Ce plan n'est pas encore disponible au paiement.", "This plan is not available for payment yet."],
  SUBSCRIPTION_NOT_FOUND: ["Abonnement introuvable.", "Subscription not found."],
  ALREADY_CANCELLED: ["L'abonnement est déjà annulé.", "The subscription is already cancelled."],
  STRIPE_NOT_CONFIGURED: ["Le paiement en ligne n'est pas disponible pour le moment.", "Online payment is not available right now."],
};

export function localizedApiError(locale: Locale | undefined, code: string | undefined, fallback: string, httpStatus?: number) {
  const en = locale === "en-CA";
  const entry = code ? API_ERROR_MESSAGES[code] : undefined;
  if (entry) return en ? entry[1] : entry[0];
  // Erreur de validation (message brut du validateur) ou erreur serveur : message générique.
  if (code === "INTERNAL_SERVER_ERROR" || code === "REQUEST_FAILED" || /^\s*[[{]/.test(fallback)) {
    if (httpStatus === 400 || /^\s*[[{]/.test(fallback)) {
      return en ? "Some information is missing or invalid." : "Certaines informations sont manquantes ou invalides.";
    }
    return en ? "An error occurred. Please try again." : "Une erreur est survenue. Réessayez.";
  }
  return fallback;
}

export function networkErrorMessage(locale: Locale | undefined) {
  return locale === "en-CA"
    ? "Unable to reach the server. Check your connection."
    : "Impossible de contacter le serveur. Vérifiez votre connexion.";
}
