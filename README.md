<div align="center">

```
    ████████╗███████╗███╗   ██╗████████╗██╗███╗   ██╗███████╗██╗
    ╚══██╔══╝██╔════╝████╗  ██║╚══██╔══╝██║████╗  ██║██╔════╝██║
       ██║   █████╗  ██╔██╗ ██║   ██║   ██║██╔██╗ ██║█████╗  ██║
       ██║   ██╔══╝  ██║╚██╗██║   ██║   ██║██║╚██╗██║██╔══╝  ██║
       ██║   ███████╗██║ ╚████║   ██║   ██║██║ ╚████║███████╗███████╗
       ╚═╝   ╚══════╝╚═╝  ╚═══╝   ╚═╝   ╚═╝╚═╝  ╚═══╝╚══════╝╚══════╝
                          ██████╗ ██████╗ ███████╗
                         ██╔════╝ ██╔══██╗██╔════╝
                         ██║  ███╗██████╔╝█████╗
                         ██║   ██║██╔══██╗██╔══╝
                         ╚██████╔╝██║  ██║███████╗
                          ╚═════╝ ╚═╝  ╚═╝╚══════╝
```

# 🚀 GenAI Studio — SaaS IA Multi-Modale

**Plateforme SaaS de génération IA multi-modale — Texte, Image & Audio**

[![Next.js](https://img.shields.io/badge/Next.js-14.x-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748?logo=prisma)](https://www.prisma.io/)
[![Stripe](https://img.shields.io/badge/Stripe-Payments-635BFF?logo=stripe)](https://stripe.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7.x-DC382D?logo=redis)](https://redis.io/)
[![License](https://img.shields.io/badge/License-DataSphere_Innovation-FF6B00)](#license)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://www.docker.com/)

---

</div>

## 🌟 Vue d'ensemble

**GenAI Studio** est une plateforme SaaS complète propulsée par l'Intelligence Artificielle, conçue pour générer du contenu **texte, image et audio** à partir de prompts naturels. Construite avec Next.js 14, elle intègre les modèles GPT-4, Claude 3, DALL-E 3 et plus encore.

## ✨ 15 Fonctionnalités Principales

| # | Fonctionnalité | Description |
|---|---------------|-------------|
| 1 | 📝 **Génération de Texte** | GPT-4o & Claude 3 avec streaming temps réel |
| 2 | 🎨 **Génération d'Images** | DALL-E 3 avec contrôle taille et style |
| 3 | 🎵 **Génération Audio** | Synthèse vocale et musique IA |
| 4 | 💳 **Facturation Stripe** | Plans Free, Pro ($29/mo) et Enterprise ($99/mo) |
| 5 | 📋 **Templates de Prompts** | Bibliothèque de prompts optimisés par catégorie |
| 6 | 🌙 **Mode Sombre** | Thème clair/sombre avec transition fluide |
| 7 | 📤 **Export Multi-Format** | TXT, MD, JSON, PNG, SVG, WAV, MP3 |
| 8 | 📊 **Tableau de Bord** | Statistiques d'utilisation, graphiques, historique |
| 9 | ⚡ **Rate Limiting** | Limites par plan avec Redis |
| 10 | 🔑 **Clés API** | Gestion multi-clés pour chaque provider IA |
| 11 | 👥 **Organisations** | Workspaces collaboratifs multi-utilisateurs |
| 12 | ⭐ **Favoris** | Sauvegarde et organisation des générations |
| 13 | 🔄 **Streaming** | Réponse en temps réel via Server-Sent Events |
| 14 | 🔒 **Authentification** | NextAuth.js avec providers OAuth |
| 15 | 🐳 **Docker Ready** | Déploiement complet avec docker-compose |

## 💰 Tarification

| Plan | Prix | Générations/mois | Modèles IA | Support |
|------|------|-----------------|------------|---------|
| **Free** | $0 | 50 | GPT-3.5, DALL-E 1 | Communauté |
| **Pro** ⭐ | $29/mois | Illimité | GPT-4o, Claude 3, DALL-E 3 | Prioritaire |
| **Enterprise** | $99/mois | Illimité+ | Tous + Custom | Dédié 24/7 |

## 🏗️ Architecture

```
genai-studio/
├── prisma/
│   └── schema.prisma          # Schéma de base de données
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Layout racine avec providers
│   │   ├── page.tsx            # Landing page
│   │   ├── dashboard/page.tsx  # Tableau de bord
│   │   ├── generate/page.tsx   # Studio de génération
│   │   └── api/
│   │       ├── generate/route.ts        # API génération IA
│   │       └── stripe/
│   │           ├── webhook/route.ts     # Webhook Stripe
│   │           └── checkout/route.ts    # Checkout Stripe
│   ├── components/             # Composants React
│   ├── lib/                    # Utilitaires et intégrations
│   │   ├── ai/                 # Providers IA
│   │   └── stripe/             # Client Stripe
│   └── hooks/                  # Custom React hooks
├── docker-compose.yml
├── next.config.js
├── tailwind.config.ts
└── package.json
```

## 🚀 Installation

### Prérequis
- Node.js 20+
- PostgreSQL 16+
- Redis 7+
- Docker & Docker Compose (optionnel)

### Installation rapide

```bash
# Cloner le dépôt
git clone https://github.com/datasphereinnovation/genai-studio.git
cd genai-studio

# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp .env.example .env.local

# Générer le client Prisma
npx prisma generate

# Lancer les migrations
npx prisma migrate dev

# Développer
npm run dev
```

### Avec Docker

```bash
docker compose up -d
```

L'application sera disponible sur `http://localhost:3000`.

## 🔧 Variables d'Environnement

Voir [`.env.example`](.env.example) pour la liste complète.

## 🛠️ Stack Technique

- **Frontend** — Next.js 14 (App Router), React 18, TypeScript, TailwindCSS, Framer Motion
- **Backend** — Next.js API Routes, Prisma ORM
- **Base de données** — PostgreSQL 16
- **Cache** — Redis 7
- **Stockage** — MinIO (S3-compatible)
- **Paiement** — Stripe
- **IA** — OpenAI GPT-4o, Anthropic Claude 3, DALL-E 3

## 📜 Licence

© 2024 **Sekouna KABA** — DataSphere Innovation — https://datasphereinnovation.fr

Voir le fichier [LICENSE](LICENSE) pour plus de détails.

---

<div align="center">

**Construit avec ❤️ par [DataSphere Innovation](https://datasphereinnovation.fr)**

</div>
