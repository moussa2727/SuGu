# Ordre d'implémentation optimal

> Prérequis validés : authentification (JWT, guards, décorateurs), gestion des utilisateurs (CRUD, rôles, activation/désactivation), PrismaService, RedisService, QueueService, WebSocket Gateway de base.

---

## Phase 1 — Socle métier

> Tout le reste dépend de ces deux entités. Un produit sans company ni catégorie ne peut pas exister.

### Étape 1 — Companies

Le manager doit avoir une company avant de pouvoir faire quoi que ce soit dans le système.

- Création company avec taux de commission (min 2.5%)
- Activation / désactivation par admin avec cascade manager + produits
- Désactivation company par manager avec cascade produits uniquement
- Guard anti-auto-désactivation manager
- WebSocket — diffusion des changements d'état

→ Se référer au **companies-workflow.yaml** avant d'implémenter.

---

### Étape 2 — Categories

Les produits nécessitent une catégorie existante. Doit être prêt avant toute création de produit.

- CRUD admin uniquement
- Arbre hiérarchique avec validation anti-cycle
- Ordonnancement manuel + fallback automatique par nombre de produits actifs décroissant
- Suppression avec déplacement des produits vers la catégorie parente
- WebSocket — diffusion des mutations de l'arbre

→ Se référer au **categories-workflow.yaml** avant d'implémenter.

---

## Phase 2 — Produits et Stock

> Les commandes, le panier et les reviews dépendent tous des produits. Doit être stable avant de continuer.

### Étape 3 — Products

Entité centrale de la marketplace. Bloque tout le reste.

- CRUD manager (ses produits uniquement)
- Liaison company + catégorie obligatoire
- Règle de visibilité — product + manager + company tous actifs
- Filtrage public par défaut
- WebSocket — diffusion des changements produit

→ Se référer au **products-workflow.yaml** avant d'implémenter.

---

### Étape 4 — Stock

Dépend des produits. Doit être implémenté immédiatement après pour garantir la cohérence des commandes.

- Mouvements ORDER, RETURN, ADJUSTMENT, LOSS, IMPORT
- Seuil d'alerte par produit avec défaut à 5 unités
- Blocage stock négatif
- Alertes temps réel via WebSocket au manager et à l'admin

→ Se référer au **stock-workflow.yaml** avant d'implémenter.

---

## Phase 3 — Panier et Commandes

> Dépendent des produits et du stock. Impossible de commander sans produits stables.

### Étape 5 — Cart

Le panier est le prérequis direct du checkout. Doit être fonctionnel avant les commandes.

- Persistance API (pas localStorage)
- Fusion panier anonyme post-login
- Revalidation des articles avant checkout (prix, stock, disponibilité)
- Conversion atomique panier vers commande
- Cron nettoyage paniers abandonnés
- WebSocket — mise à jour badge et mini-cart temps réel

→ Se référer au **cart-workflow.yaml** avant d'implémenter.

---

### Étape 6 — Orders

Dépend du panier, des produits et du stock. Dernière brique transactionnelle du système.

- Création avec snapshot prix et transaction atomique
- Workflow statuts avec transitions validées
- Annulation avec remise en stock
- Cron annulation automatique des commandes PENDING non payées après 60 minutes
- Commissions sur 14 jours glissants par manager selon taux personnel
- WebSocket — temps réel par room (company room + admin room)

→ Se référer au **order-workflow.yaml** avant d'implémenter.

---

## Phase 4 — Reviews et Notifications

> Fonctionnalités enrichissantes. Dépendent des produits et commandes déjà stables.

### Étape 7 — Reviews

Dépend des produits pour la liaison et des commandes pour la cohérence métier.

- Un avis par client par produit
- Calcul note moyenne produit après chaque mutation
- Calcul note moyenne company — moyenne des moyennes produits ayant au moins un avis
- Modération admin (masquage)
- Likes authentifiés — un client ne peut pas liker son propre avis
- WebSocket — diffusion des nouveaux avis et mises à jour de notes

→ Se référer au **reviews-workflow.yaml** avant d'implémenter.

---

### Étape 8 — Notifications

Dépend de tous les modules précédents pour ses déclencheurs. Doit être implémenté en dernier dans cette phase.

- Notifications in-app manager et admin uniquement
- Déclencheurs automatiques — commande, stock bas, commission, désactivation
- Broadcast admin ciblé par rôle
- Suppression individuelle définitive par le destinataire
- WebSocket — compteur temps réel et push instantané

→ Se référer au **notifications-workflow.yaml** avant d'implémenter.

---

## Phase 5 — Analytics et Export

> Agrège les données de tous les modules. Doit être implémenté en dernier quand toutes les sources sont stables.

### Étape 9 — Analytics

Consomme toutes les données du système. Aucun sens avant que les autres modules soient complets.

- Métriques ventes, produits, stock, reviews, commissions
- Métriques clients et catégories (admin uniquement)
- Granularité jour / semaine / mois / année + périodes glissantes configurables
- Cache des résultats historiques avec invalidation ciblée par événement
- WebSocket — mise à jour temps réel des KPIs
- Export PDF et CSV dans le périmètre strict de l'utilisateur demandeur

→ Se référer au **analytics-workflow.yaml** avant d'implémenter.

---

## Règles transversales

Ces règles s'appliquent à chaque module sans exception.

**À chaque module :**
- Guards de rôle appliqués sur chaque endpoint dès le début — jamais en retro-fit
- WebSocket branché dès l'implémentation du module — jamais ajouté après coup
- Cache Redis invalidé sur chaque mutation dès le début — jamais optimisé après
- Tests d'intégration validés par module avant de passer au suivant

**Ordre interne de chaque module :**

| Ordre | Étape |
|---|---|
| 1 | Schéma Prisma + migration |
| 2 | Repository / accès base de données |
| 3 | Service + logique métier |
| 4 | Guards et décorateurs spécifiques |
| 5 | Contrôleur REST + DTOs |
| 6 | Gateway WebSocket |
| 7 | Cron jobs si applicable |
| 8 | Branchement analytics si applicable |