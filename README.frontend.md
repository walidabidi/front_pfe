# Régularisation Front-End — Angular 17 + Tailwind CSS

Interface back-office pour la gestion des régularisations de paiement.

## Stack
- **Angular 17** (standalone components, signals)
- **Tailwind CSS 3** (dark theme)
- **Nginx** (serve + proxy API)
- **Docker** multi-stage build

## Pages
| Route | Accès | Description |
|-------|-------|-------------|
| `/login` | Public | Connexion |
| `/dashboard` | USER / ADMIN | Vue d'ensemble |
| `/regularisation` | USER / ADMIN | Fetch + Process |
| `/stats` | USER / ADMIN | Tableau filtrable |
| `/failed` | USER / ADMIN | Échecs + résolution |
| `/admin/users` | ADMIN seulement | Gestion utilisateurs |

---

## Environments — DEV vs PROD

| | DEV | PROD |
|---|---|---|
| **Profil Angular** | `development` | `production` |
| **Fichier env** | `environment.ts` | `environment.prod.ts` |
| **Nginx conf** | `nginx/nginx.dev.conf` | `nginx/nginx.prod.conf` |
| **Proxy API** | `host.docker.internal:8080` | `172.17.13.50:8080` |
| **URL frontend** | `http://localhost:4200` | `http://172.17.13.50:4200` |
| **Source maps** | ✅ activées | ❌ désactivées |
| **Optimisation** | ❌ désactivée | ✅ activée |

---

## Structure des fichiers de config

```
projet/
├── Dockerfile                        # Multi-stage build (ARG BUILD_CONFIGURATION + NGINX_CONF)
├── docker-compose.frontend.yml       # Services dev et prod séparés
├── nginx/
│   ├── nginx.dev.conf                # Proxy → host.docker.internal:8080
│   └── nginx.prod.conf               # Proxy → 172.17.13.50:8080
└── src/environments/
    ├── environment.ts                # Dev  (apiUrl: '/api')
    └── environment.prod.ts           # Prod (apiUrl: '/api')
```

---

## Switch DEV ↔ PROD

### 🔵 DEV (localhost:4200)

```bash
docker-compose -f docker-compose.frontend.yml --profile dev up -d --build
```

Ce qui se passe en coulisses :
- Angular build avec `--configuration development` → utilise `environment.ts`
- Nginx charge `nginx.dev.conf` → proxy `/api/` vers `host.docker.internal:8080`
- Frontend accessible sur `http://localhost:4200`

---

### 🟢 PROD (172.17.13.50:4200)

```bash
docker-compose -f docker-compose.frontend.yml --profile prod up -d --build
```

Ce qui se passe en coulisses :
- Angular build avec `--configuration production` → utilise `environment.prod.ts`
- Nginx charge `nginx.prod.conf` → proxy `/api/` vers `172.17.13.50:8080`
- Frontend accessible sur `http://172.17.13.50:4200`

---

### Vérifier quel environnement tourne

```bash
# Voir les conteneurs actifs
docker ps

# Logs en temps réel
docker-compose -f docker-compose.frontend.yml logs -f

# Vérifier la conf Nginx chargée dans le conteneur
docker exec regularisation-frontend-prod cat /etc/nginx/conf.d/default.conf
```

---

### Arrêter / Redémarrer

```bash
# Arrêter le service dev
docker-compose -f docker-compose.frontend.yml --profile dev down

# Arrêter le service prod
docker-compose -f docker-compose.frontend.yml --profile prod down

# Rebuild sans cache (si problème de build)
docker-compose -f docker-compose.frontend.yml --profile prod build --no-cache
docker-compose -f docker-compose.frontend.yml --profile prod up -d
```

---

## Démarrage local (sans Docker)

```bash
# Installer les dépendances
npm install --legacy-peer-deps

# Démarrer en dev (utilise environment.ts)
npm start
# → http://localhost:4200

# Builder manuellement en prod (utilise environment.prod.ts)
npx ng build --configuration production
```

> En mode local sans Docker, configurer un proxy Angular pour rediriger `/api` vers Spring Boot.
> Créer un fichier `proxy.conf.json` à la racine :
> ```json
> {
>   "/api": {
>     "target": "http://localhost:8080",
>     "secure": false,
>     "changeOrigin": true
>   }
> }
> ```
> Puis dans `angular.json` sous `serve > options` : `"proxyConfig": "proxy.conf.json"`

---

## Configuration

- **`apiUrl`** : toujours `/api` (relatif) dans les deux environments — c'est Nginx qui résout la cible réelle selon l'env
- **Nginx DEV** : proxy `/api/` → `http://host.docker.internal:8080/api/` (machine hôte Windows/Mac)
- **Nginx PROD** : proxy `/api/` → `http://172.17.13.50:8080/api/` (VM Linux)

> ⚠️ Sur **Linux natif** (pas Docker Desktop), `host.docker.internal` n'existe pas.
> En dev sur Linux, remplacer dans `nginx.dev.conf` par l'IP de la passerelle Docker :
> ```bash
> ip route | grep default   # → ex: 172.17.0.1
> ```

---

## Filtres disponibles (page Statistiques)
- Facturier : STEG, SONEDE, STA, TOPNET, CNTE
- FSP Solution : ENDACASH, WAFACASH, Zitouna Paiement
- Statut : SUCCESS / FAILED
- Traité par (admin uniquement)
- Date début / fin
