# README - Composants Produits E-commerce

## Vue d'ensemble

Ce document décrit les spécifications fonctionnelles pour quatre composants principaux d'une boutique e-commerce :

1. **Catalogue produits** - Affichage organisé par catégories avec filtres et pagination
2. **Barre de recherche rapide** - Recherche dynamique de produits
3. **Recommandations personnalisées (ShouldLove)** - Suggestions basées sur le comportement utilisateur
4. **Top produits** - Classement des meilleures ventes

---

## Table des matières

1. [Catalogue produits](#1-catalogue-produits)
2. [Barre de recherche rapide](#2-barre-de-recherche-rapide)
3. [Recommandations personnalisées (ShouldLove)](#3-recommandations-personnalisées-shouldlove)
4. [Top produits](#4-top-produits-produits-les-plus-vendus)

---

## 1. Catalogue produits

### User Story

**Titre** : Affichage du catalogue produits avec organisation par catégories et filtres

**En tant que** : Visiteur / client de la boutique

**Je veux** : Pouvoir parcourir tous les produits du catalogue, organisés visuellement par catégories (deux lignes par catégorie), avec la possibilité de filtrer et paginer les résultats

**Afin de** : Découvrir facilement l'ensemble de l'offre, comparer les produits d'une même famille et accéder rapidement aux détails de ceux qui m'intéressent

### Critères d'acceptation

| #     | Critère                                                                                                      | Statut |
| ----- | ------------------------------------------------------------------------------------------------------------ | ------ |
| AC-01 | L'affichage est accessible sans authentification (public)                                                    |        |
| AC-02 | Les produits sont regroupés par catégorie                                                                    |        |
| AC-03 | Chaque catégorie occupe exactement deux lignes consécutives de cartes produits                               |        |
| AC-04 | Chaque carte produit affiche : nom, prix, photo, description courte, référence (si disponible), note moyenne |        |
| AC-05 | Un système de filtres permet de trier par : catégorie, prix, note, etc.                                      |        |
| AC-06 | Une pagination permet de naviguer entre les pages de résultats                                               |        |
| AC-07 | Un clic sur un produit redirige vers sa page de détail                                                       |        |
| AC-08 | Les produits d'une même catégorie sont facilement identifiables visuellement                                 |        |
| AC-09 | L'affichage est responsive (mobile, tablette, desktop)                                                       |        |
| AC-10 | Les filtres et la pagination persistent ou se réinitialisent de manière intuitive                            |        |

### Cas d'usage

#### Scénario nominal

1. L'utilisateur arrive sur la page des produits
2. Il voit les catégories s'afficher les unes après les autres
3. Pour chaque catégorie, il parcourt les deux lignes de produits
4. Il applique un filtre "prix < 50€"
5. La liste se met à jour et affiche uniquement les produits correspondants
6. Il clique sur un produit qui l'intéresse
7. Il est redirigé vers la page de détail du produit

#### Scénario alternatif (filtre vide)

- L'utilisateur applique des filtres trop restrictifs
- Aucun produit ne correspond aux critères
- Un message "Aucun produit trouvé" s'affiche
- L'utilisateur peut réinitialiser les filtres en un clic

#### Scénario de pagination

- L'utilisateur consulte la première page de résultats
- Il clique sur "Page suivante"
- Les produits de la page 2 s'affichent
- Les filtres appliqués restent actifs

---

## 2. Barre de recherche rapide

### User Story

**Titre** : Barre de recherche rapide de produits

**En tant que** : Visiteur / client de la boutique

**Je veux** : Pouvoir saisir un terme de recherche (nom, description, attribut) dans une barre de recherche visible et réactive

**Afin de** : Trouver rapidement et efficacement un produit spécifique sans avoir à parcourir manuellement tout le catalogue

### Critères d'acceptation

| #     | Critère                                                                                         | Statut |
| ----- | ----------------------------------------------------------------------------------------------- | ------ |
| AC-01 | La barre de recherche est visible sur toutes les pages produits (ou en en-tête global)          |        |
| AC-02 | L'accès est public, aucune authentification requise                                             |        |
| AC-03 | La recherche filtre les produits par : nom, description, prix, référence (si disponible)        |        |
| AC-04 | Les résultats se mettent à jour dynamiquement (sans rechargement de page)                       |        |
| AC-05 | Un champ de saisie avec icône de loupe (ou bouton de recherche) est présent                     |        |
| AC-06 | Un placeholder explicite guide l'utilisateur (ex: "Rechercher un produit...")                   |        |
| AC-07 | La recherche est insensible à la casse (majuscules/minuscules)                                  |        |
| AC-08 | Les accents sont pris en charge ou normalisés (ex: "café" trouve "cafe")                        |        |
| AC-09 | Un message "Aucun résultat" s'affiche si la recherche ne retourne rien                          |        |
| AC-10 | L'utilisateur peut réinitialiser la recherche (bouton ✕ ou champ vide)                          |        |
| AC-11 | La recherche est compatible avec les filtres existants (combinaison)                            |        |
| AC-12 | Le champ de recherche est accessible au clavier (Tab, Entrée)                                   |        |
| AC-13 | Un debounce / délai évite les appels trop fréquents (optimisation performance)                  |        |
| AC-14 | Le terme de recherche est optionnellement conservé dans l'URL (query param ?q=...) pour partage |        |

### Cas d'usage

#### Scénario nominal

1. L'utilisateur arrive sur la page des produits
2. Il saisit "iphon" dans la barre de recherche
3. Les produits contenant "iphone", "iPhone", "IPHONE" dans leur nom ou description s'affichent instantanément
4. L'utilisateur clique sur le produit recherché

#### Scénario "Aucun résultat"

- L'utilisateur saisit "produit inexistant XYZ"
- La liste des produits se vide
- Un message clair apparaît : "Aucun produit ne correspond à votre recherche"
- L'utilisateur peut effacer la recherche et recommencer

#### Scénario de combinaison filtre + recherche

- L'utilisateur sélectionne un filtre "Catégorie : Électronique"
- Il saisit "ordi" dans la barre de recherche
- Seuls les produits électroniques contenant "ordi" (ordinateur, portable, etc.) s'affichent

#### Scénario de réinitialisation

- L'utilisateur a saisi un terme de recherche
- Il clique sur le bouton ✕ (ou efface le champ)
- La liste complète des produits (ou avec filtres actifs uniquement) est restaurée

---

## 3. Recommandations personnalisées (ShouldLove)

### Description fonctionnelle

Ce composant affiche une sélection de produits recommandés pour l'utilisateur basée sur son comportement et ses préférences.

### Accessibilité

Le composant est accessible à tous les utilisateurs, y compris les visiteurs non authentifiés. Pour les utilisateurs non connectés, les recommandations sont basées sur la session en cours (historique de navigation temporaire) ou sur des produits populaires / tendances par défaut.

### Sources des recommandations

1. Produits aimés par l'utilisateur (favoris / likes)
2. Produits de la même catégorie que ceux aimés
3. Produits consultés récemment par l'utilisateur
4. Produits de la même catégorie que le produit actuellement affiché
5. Produits populaires / tendances (fallback pour nouveaux visiteurs)

### Affichage

- Plusieurs produits sont affichés simultanément (pas un seul produit)
- Une pagination permet de naviguer à travers les recommandations
- Chaque produit est affiché via un sous-composant ProductCard réutilisable

### Structure par catégorie

Les recommandations peuvent être organisées par catégorie :

- Chaque ligne peut être dédiée à une catégorie spécifique
- "Produits similaires à ceux que vous aimez"
- "Produits de la même catégorie que [produit consulté]"
- "Tendances actuelles"

### Sous-composants exploités

- **ProductCard** : Affichage individuel de chaque produit recommandé
- **Pagination** : Navigation entre les pages de recommandations
- **SectionTitle** : Titre de la section (ex: "Vous devriez aimer")
- **ProductGrid** : Grille responsive pour l'affichage des produits

### User Story

**En tant que** : Visiteur ou client connecté

**Je veux** : Voir des produits recommandés personnalisés basés sur mes préférences (produits aimés, catégories consultées, historique de navigation) et sur le produit que je consulte actuellement

**Afin de** : Découvrir plus facilement des produits susceptibles de m'intéresser et améliorer mon expérience d'achat

### Critères d'acceptation

| #     | Critère                                                             | Statut |
| ----- | ------------------------------------------------------------------- | ------ |
| AC-01 | Le composant est accessible sans authentification                   |        |
| AC-02 | Les recommandations s'affichent sous forme de plusieurs produits    |        |
| AC-03 | Une pagination permet de naviguer entre plusieurs pages de reco     |        |
| AC-04 | Les produits recommandés utilisent le sous-composant ProductCard    |        |
| AC-05 | Les recommandations tiennent compte des produits aimés par l'user   |        |
| AC-06 | Les recommandations tiennent compte de l'historique de navigation   |        |
| AC-07 | Les recommandations tiennent compte du produit actuellement affiché |        |
| AC-08 | Les recommandations par catégorie sont regroupées visuellement      |        |
| AC-09 | Un fallback affiche des produits populaires si pas d'historique     |        |
| AC-10 | Le titre de la section est dynamique (ex: "Recommandé pour vous")   |        |
| AC-11 | L'affichage est responsive (mobile, tablette, desktop)              |        |
| AC-12 | Un message "Aucune recommandation disponible" s'affiche si besoin   |        |
| AC-13 | Les recommandations se mettent à jour après un like / ajout favori  |        |
| AC-14 | Le chargement des recommandations n'impacte pas la page principale  |        |

### Schéma d'affichage

+--------------------------------------------------------------------+
| VOUS DEVRIEZ AIMER [Page 1 / 3] |
| ═══════════════════════════════════════════════════════════════ |
| |
| +------------+ +------------+ +------------+ +------------+ |
| | Produit A | | Produit B | | Produit C | | Produit D | |
| | 29€ ⭐4 | | 35€ ⭐5 | | 42€ ⭐4 | | 38€ ⭐3 | |
| | Similaire | | Similaire | | Similaire | | Similaire | |
| | à vos aime | | à vos aime | | à vos aime | | à vos aime | |
| +------------+ +------------+ +------------+ +------------+ |
| |
| +------------+ +------------+ +------------+ +------------+ |
| | Produit E | | Produit F | | Produit G | | Produit H | |
| | 22€ ⭐4 | | 45€ ⭐5 | | 31€ ⭐4 | | 27€ ⭐4 | |
| | Similaire | | Similaire | | Similaire | | Similaire | |
| | à vos aime | | à vos aime | | à vos aime | | à vos aime | |
| +------------+ +------------+ +------------+ +------------+ |
| |
| [◀ Précédent] [1] [2] [3] [Suivant ▶] |
| |
+--------------------------------------------------------------------+

### Cas d'usage

#### Scénario nominal - Utilisateur connecté avec historique

1. L'utilisateur connecté arrive sur la page produit d'un smartphone
2. Le composant ShouldLove charge les recommandations
3. Affiche la section "Recommandé pour vous" avec des produits similaires
4. L'utilisateur clique sur "Suivant" pour voir plus de recommandations
5. La pagination charge la page suivante de produits recommandés

#### Scénario - Utilisateur non connecté (fallback)

- Un visiteur non authentifié arrive sur la boutique
- Aucun historique ou préférence n'est disponible
- Le composant affiche des produits populaires / tendances
- Le titre indique "Tendances actuelles" ou "Populaires"
- L'utilisateur peut tout de même naviguer dans les recommandations

#### Scénario - Basé sur le produit consulté

- L'utilisateur consulte un produit spécifique (ex: chaise de bureau)
- Le composant affiche "Produits similaires" de la même catégorie
- Propose également des accessoires ou compléments associés
- La pagination permet d'explorer tous les produits similaires

#### Scénario - Mise à jour après like

- L'utilisateur clique sur "J'aime" / favori sur un produit
- Le composant ShouldLove recharge les recommandations
- De nouveaux produits de la même catégorie apparaissent
- L'expérience s'enrichit sans rechargement de page

#### Scénario - Aucune recommandation

- L'utilisateur n'a aucun historique et aucun produit populaire
- Le composant affiche un message : "Aucune recommandation disponible"
- Invite l'utilisateur à explorer le catalogue
- La section peut être masquée ou réduite selon configuration

### Tests d'acceptation (Gherkin)

Feature: Recommandations personnalisées ShouldLove

Scenario: Utilisateur connecté avec historique
Given je suis connecté à mon compte
And j'ai aimé des produits dans la catégorie "Électronique"
When j'arrive sur la page d'accueil
Then je vois une section "Recommandé pour vous"
And les produits affichés sont de la catégorie "Électronique"

Scenario: Basé sur le produit consulté
Given je consulte un produit de la catégorie "Maison"
When je scrolle vers la section "Produits similaires"
Then je vois des produits de la catégorie "Maison"
And le produit actuel n'apparaît pas dans les recommandations

Scenario: Pagination des recommandations
Given la section ShouldLove est affichée
And il y a plus de 8 produits recommandés
When je clique sur "Suivant"
Then la page 2 des recommandations s'affiche
And le numéro de page est mis à jour

Scenario: Fallback pour utilisateur non connecté
Given je ne suis pas connecté
And je n'ai aucun historique de session
When j'arrive sur la boutique
Then je vois une section "Tendances actuelles"
And des produits populaires sont affichés

Scenario: Aucune recommandation disponible
Given la boutique ne contient aucun produit
Or tous les produits sont déjà affichés
When le composant tente de charger les recommandations
Then un message "Aucune recommandation disponible" s'affiche

text

### Priorité et estimation

- **Priorité** : P1 (High) - Améliore significativement l'expérience utilisateur et le taux de conversion
- **Story Points** : 5 points (Complexité moyenne : logique de recommandation + pagination + état)

---

## 4. Top produits (Produits les plus vendus)

### Description fonctionnelle

Ce composant affiche exclusivement les produits les plus vendus de la boutique. Il met en avant le succès commercial des produits pour guider les utilisateurs vers les articles populaires et de confiance.

### Accessibilité

Le composant est entièrement accessible au public. Aucune authentification n'est requise pour consulter les produits les plus vendus. Cela permet aux nouveaux visiteurs de découvrir rapidement les références populaires de la boutique.

### Source des données

Les produits sont classés selon leur volume de ventes (quantité vendue) sur une période définie (30 jours, 90 jours, ou tout temps selon configuration). Seuls les produits avec un historique de ventes significatif apparaissent.

### Affichage

- Plusieurs produits sont affichés simultanément (grille de produits)
- Une pagination permet de naviguer à travers le classement des meilleures ventes
- Chaque produit est affiché via le sous-composant ProductCard

### Interactions utilisateur

- Clic sur un produit : redirige vers la page de détail complète
- Navigation par catégorie : permet de voir les produits les plus vendus de la même catégorie que le produit consulté

### Structure par catégorie

Le composant peut afficher :

- Le classement général des meilleures ventes (toutes catégories confondues)
- Les meilleures ventes par catégorie (filtrage contextuel)
- Les meilleures ventes de la même catégorie qu'un produit consulté

### Sous-composants exploités

- **ProductCard** : Affichage individuel de chaque produit
- **Pagination** : Navigation entre les pages du classement
- **ProductGrid** : Grille responsive pour l'affichage des produits
- **SectionHeader** : Titre de la section avec informations contextuelles

### User Story

**En tant que** : Visiteur ou client de la boutique

**Je veux** : Voir exclusivement les produits les plus vendus, classés par popularité, avec la possibilité de naviguer à travers le classement et de filtrer par catégorie

**Afin de** : Découvrir rapidement les produits de confiance qui ont fait leurs preuves auprès des autres clients et prendre une décision d'achat plus facilement

### Critères d'acceptation

| #     | Critère                                                                      | Statut |
| ----- | ---------------------------------------------------------------------------- | ------ |
| AC-01 | Le composant est accessible sans authentification                            |        |
| AC-02 | Seuls les produits avec un historique de ventes sont affichés                |        |
| AC-03 | L'affichage présente plusieurs produits simultanément (grille)               |        |
| AC-04 | Une pagination permet de naviguer dans le classement des ventes              |        |
| AC-05 | Un clic sur un produit redirige vers sa page de détail                       |        |
| AC-06 | Les produits utilisent le sous-composant ProductCard pour l'affichage        |        |
| AC-07 | Le classement est ordonné par volume de ventes (décroissant)                 |        |
| AC-08 | Un badge "Meilleure vente" ou "Top vente" est affiché sur les cartes         |        |
| AC-09 | L'utilisateur peut voir les top produits d'une catégorie spécifique          |        |
| AC-10 | Lorsqu'un produit est consulté, les top produits de sa catégorie s'affichent |        |
| AC-11 | Un message "Aucun produit vendu" s'affiche si le classement est vide         |        |
| AC-12 | L'affichage est responsive (mobile, tablette, desktop)                       |        |
| AC-13 | Le nombre de ventes (quantité) peut être affiché sur chaque carte            |        |
| AC-14 | La période de calcul des ventes est configurable (30j, 90j, tout temps)      |        |
| AC-15 | Le chargement des top produits n'impacte pas les performances de la page     |        |

### Schéma d'affichage
