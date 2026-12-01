# Ecole_AI — Plateforme Intelligente de Gestion Scolaire & Soutien à la Carte

> **Projet de Fin d'Études (PFE) — Master 2 SIW**  
> **Auteur :** BELMAKSENE Souhaib (ESI-SBA)  
> **Encadrant :** Pr. Abdelhak-Djamel SERIAI (Université de Montpellier)  
> **Référence :** `[ESI-SBA-Ecole-Souhaib]`

---

## 📁 Organisation du dépôt

```text
Ecole_AI/
├── backend/                  # Architecture Microservices NestJS (API Gateway + services) + Prisma ORM
├── frontend-web/             # Application Web Next.js (React / TypeScript / Tailwind)
├── mobile/                   # Application Mobile Flutter (Dart)
├── tests/                    # Suites de tests E2E automatisés (Selenium WebDriver) & rapports
└── docs/
    ├── comptes-rendus/       # Comptes rendus officiels des réunions d'encadrement (PDF)
    ├── bilans/               # Bilans d'avancement périodiques (PDF)
    ├── livrables/            # État de l'art, Backlog v0.1/v0.2, Contexte algérien, Gantt (PDF/MD)
    └── sources/              # Scripts générateurs Python, sources HTML et logos institutionnels
```

## 🛠️ Stack Technique Cible

- **Backend :** Node.js, NestJS (Monorepo Microservices + API Gateway), PostgreSQL, Prisma ORM, MinIO (S3)
- **Frontend Web :** Next.js, React, TypeScript, Tailwind CSS
- **Mobile :** Flutter / Dart
- **Qualité & Tests :** Jest (Unitaire/Intégration), Selenium WebDriver (E2E), SonarQube Cloud
- **Déploiement & Observabilité :** Docker, Docker Compose, Prometheus, Grafana, OpenTelemetry
