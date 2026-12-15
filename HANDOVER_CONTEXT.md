# HANDOVER_CONTEXT.md — hk-band-lab (Day-1 Architecture)

## Overview
- **App**: `hk-band-lab` (Hong Kong Kids Band & Rhythm Sequencer)
- **Audience & Curriculum**: Under-13 Hong Kong primary school music curriculum, bilingual (`繁體中文` / `English`), deterministic Music Buddy helpers (no generative AI).

## Tech Stack
- **Frontend**: React + Vite + TypeScript + Tailwind CSS
- **Backend**: Express 4 (`server.ts`)
- **Audio & Assets**: Tone.js local-only synthesis and local assets (zero external CDNs)

## Git Branches
- `main`: Untouched GitHub baseline
- `dev`: Active working & auto-deploy branch

## Deployment Target
- **GCP Project**: `hk-band-lab` (region `asia-east1`)
- **Artifact Registry**: `hk-band-lab`
- **Service**: Cloud Run (`--min-instances 0`, port `8080`)
- **Deployer Service Account**: `gh-deployer@hk-band-lab.iam.gserviceaccount.com`
- **CI/CD**: Keyless OIDC via `.github/workflows/deploy.yml`
