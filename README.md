# DevBoard

Tableau de bord personnel pour suivre et piloter les projets que j'héberge sur Railway (bots Discord, sites) depuis une seule interface.

## Fonctionnalités

- **Vue Railway** : statut du dernier déploiement de chaque service, redéploiement, logs de build et d'exécution par déploiement, estimation de la consommation du mois
- **Sondes uptime** : vérification HTTP périodique de chaque projet, graphe du temps de réponse, uptime, temps moyen et p95 sur 24 h, 7 j et 30 j, liste des incidents
- **Alertes Discord** : message par webhook quand une sonde tombe ou revient, et quand un service Railway passe en échec ou redevient sain
- **Fiche projet** : dernier commit, issues et statut de la CI via l'API GitHub, runbook et liens utiles
- **Accès restreint** : connexion par GitHub OAuth, limitée à une liste de comptes autorisés

## Stack

Next.js 16 (App Router, server actions) · React 19 · TypeScript · Prisma + PostgreSQL · NextAuth v5 · Tailwind CSS 4 · Recharts · API GraphQL de Railway

Développé avec l'aide de Claude Code (assistant de programmation IA).

## Lancer en local

Prérequis : Node.js 20+, une base PostgreSQL, une OAuth App GitHub et un token d'API Railway.

```bash
git clone https://github.com/Cllx000/devboard.git
cd devboard
npm install
cp .env.example .env    # puis remplir les valeurs (le fichier détaille chacune)
npm run db:push         # crée les tables
npm run dev             # http://localhost:3000
```

Les sondes tournent toutes les minutes grâce au planificateur intégré (`ENABLE_SCHEDULER=true`). On peut aussi les déclencher depuis un cron externe avec `GET /api/cron/checks` et le header `Authorization: Bearer <CRON_SECRET>`.

## Sécurité

- Connexion uniquement par GitHub OAuth, limitée aux comptes listés dans `ALLOWED_LOGINS` : aucun mot de passe n'est stocké.
- `/api/cron/checks` refuse toute requête sans `Authorization: Bearer <CRON_SECRET>`, et reste fermé si le secret n'est pas configuré. Le secret est comparé en temps constant.
- Les erreurs internes restent dans les logs serveur et ne sont pas renvoyées dans les réponses HTTP.
- Aucun secret dans le dépôt : tout passe par des variables d'environnement, décrites dans `.env.example`.

## Ce que j'ai appris

J'ai construit DevBoard pour suivre au même endroit les bots et sites que j'héberge, être prévenu dès qu'un bot plante plutôt que de l'apprendre par sa communauté, et assurer le suivi que je promets à mes clients après livraison.

Le plus difficile a été le planificateur : faire tourner des vérifications toutes les minutes à l'intérieur d'une application Next.js (démarrées depuis `instrumentation.ts`), alors que Next.js n'est pas conçu pour des tâches de fond.

Si je recommençais, je donnerais à chaque projet sa propre base de données : DevBoard partage la sienne avec un bot, et Prisma a voulu supprimer la table de ce bot lors d'un déploiement. J'ajouterais aussi des tests automatisés sur l'authentification et l'endpoint cron, que j'ai vérifiés à la main avec `curl`.
