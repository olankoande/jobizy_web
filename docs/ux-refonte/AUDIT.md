# Audit UX et refonte du frontend web (décembre 2026)

Captures : `avant/` et `apres/` (données factices, 1366×900 et 390×844).

## Ce qui perdait l'utilisateur

| # | Constat | Parcours | Gravité |
|---|---------|----------|---------|
| 1 | Menu latéral plat de 10 (client) à 14 (prestataire) liens, sans regroupement : rien n'indique où se trouvent l'activité, l'offre ou le compte. | Tous | Élevée |
| 2 | Notifications absentes du menu ; la cloche ouvrait toujours l'espace **client**, même depuis l'espace prestataire, et aucun lien du menu n'était actif sur cette page. | Notifications | Élevée |
| 3 | Notifications non cliquables : on ne pouvait pas aller à l'offre, au message ou à la mission concernée. Préférences présentées comme de grosses cases à cocher, libellé « Push PWA ». | Notifications | Élevée |
| 4 | Barre du bas mobile : « Tableau de bord » restait surligné sur toutes les pages (`NavLink` sans `end`) ; aucun accès au reste du menu ; pas de sélecteur Client/Prestataire sur téléphone. | Mobile | Élevée |
| 5 | Versements (Stripe) cachés au milieu des Paramètres, avec des textes internes (« pour que le dashboard tienne sa promesse… »). | Prestataire : versements | Élevée |
| 6 | Tableau de bord prestataire : textes internes affichés (« Levier d'upgrade », « Upgrade lever »), coches vertes même sur les éléments **à faire**, « Plan Gratuit » mais « Réponses restantes : Illimitées », section « Ce qui a bougé récemment » qui répète les demandes. La checklist de démarrage clignotait au chargement. | Prestataire : tableau de bord | Moyenne |
| 7 | Abonnement : titre « Comparer les plans par résultat business, pas seulement par étiquette », caractéristiques « Priorité 0 », plan « Recommandé » choisi par position, arrêt du renouvellement sans confirmation. | Prestataire : abonnement | Moyenne |
| 8 | Accents manquants dans des centaines de libellés français (« Deconnexion », « Reponses », « Telephone », « Preferences »…), et jargon (« leads », « wizard », « tunnel », « ROI »). | Tous (FR) | Moyenne |
| 9 | Erreurs globales impossibles à fermer ; bloc « Synchronisation Jobizy en cours » avec squelette qui pousse la page à chaque rechargement. | Tous | Moyenne |
| 10 | Tableau de bord client sans « prochaine action » : 3 offres attendaient une décision sans que rien ne le signale. | Client : demandes | Moyenne |
| 11 | États vides sans icône ni explication ; page 404 en styles en ligne, une seule sortie. | Tous | Faible |

## Ce qui a changé

- **Navigation regroupée** par intention. Client : *Mon activité / Trouver un service / Mon compte*. Prestataire : *Mon activité / Mon offre / Revenus et performance / Mon compte*. Libellés harmonisés (« Mes missions », « Mes offres envoyées », « Demandes disponibles » partout, y compris le bouton d'en-tête qui disait « Opportunités »).
- **Notifications** dans le menu des deux espaces, avec compteur ; nouvelle route `/pro/notifications` pour rester dans l'espace prestataire. Page refaite : filtre Toutes / Non lues, regroupement Aujourd'hui / Cette semaine / Plus ancien, icône par type, chaque ligne ouvre l'écran où agir. Préférences en interrupteurs avec une phrase d'explication.
- **Mobile** : barre du bas Accueil / Demandes / Missions / Messages / **Menu** (ouvre le tiroir complet, avec le compteur de notifications), état actif corrigé, sélecteur Client / Prestataire et bouton Fermer en tête du tiroir, zone sûre iPhone respectée.
- **Versements** : écran dédié `/pro/versements` (étapes, état clair, montants, bouton Stripe). Les anciens liens de retour Stripe `/pro/parametres?payouts=…` redirigent automatiquement.
- **Paramètres prestataire** simplifiés : notifications + raccourcis (Versements, Abonnement, Profil public, Compte personnel).
- **Tableau de bord prestataire** : en-tête avec le nombre de demandes en attente, démarrage compact (étape suivante mise en avant, plus de clignotement), indicateurs cliquables, carte « Profil public » avec score et vraies coches, carte « Votre forfait » cohérente avec la limite du forfait gratuit.
- **Tableau de bord client** : encadré « prochaine action » (offres à comparer, brouillon à publier).
- **Abonnement** : en-tête clair, caractéristiques lisibles (« Jusqu'à 40 réponses aux demandes », « Placement prioritaire »), « Recommandé » sur le forfait Pro par code, badge « Votre forfait », confirmation avant d'arrêter le renouvellement.
- **Retours visuels** : barre de progression fine en haut de l'écran au lieu du bloc de synchronisation ; messages avec icône, bouton Fermer, confirmations qui disparaissent après 6 s ; focus clavier visible.
- **Composants partagés** : `PageHeader`, `EmptyState` avec icône, encadrés `callout` (action, info, avertissement, succès), page 404 avec trois sorties.
- **Français** : accents rétablis dans le dictionnaire et les pages, jargon remplacé ; l'anglais est inchangé hors libellés de navigation.

## Restant à traiter (hors de cette PR)

- `ProviderActivationPage` affiche des chiffres inventés (« +1000 prestataires actifs », « 4.8/5 ») : à brancher sur de vraies données ou à retirer.
- Beaucoup de clés inutilisées dans `i18n.ts` contiennent encore des notes de conception internes ; à supprimer.
- `ClientRequestsPage` (1 500 lignes) mériterait une passe dédiée sur la comparaison des offres.
- Le backend pourrait renvoyer directement vers `/pro/versements` dans les liens Stripe (`orders.ts`), la redirection côté web couvre déjà le cas.
