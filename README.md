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
