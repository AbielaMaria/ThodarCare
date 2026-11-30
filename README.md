
# ThodarCare

### Multilingual Voice-First Healthcare Coordination Platform

ThodarCare is a multilingual, voice-first healthcare coordination platform designed to improve continuity of care between Primary Health Centres (PHCs), patients, healthcare workers, referring doctors, and receiving hospitals.

It helps coordinate patient referrals, communicate referral updates, and support follow-ups across Tamil, English, Hindi, Telugu, and Malayalam.

## Key Features

- **Multilingual Voice Interaction:** Supports Tamil, English, Hindi, Telugu, and Malayalam.
- **Digital Patient Referrals:** Enables referring doctors to create and manage patient referrals.
- **Patient Coordination:** Helps patients understand referral instructions and track referral progress.
- **Healthcare Worker Support:** Supports ASHA/ANM workers in coordinating patient follow-ups.
- **Hospital Coordination:** Connects referring facilities with receiving hospitals and specialties.
- **Referral Tracking:** Supports monitoring referral status and continuity of care.
- **Voice Assistant:** Provides voice-based interaction for healthcare coordination.
- **Demo Mode:** The main application can start without AI API keys. Key-dependent features can be configured separately.

## Technology Stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, Express, TypeScript
- Database and Authentication: Supabase
- AI Integration: Google Gemini
- Speech Services: Gemini and Sarvam AI
- Deployment: Docker and Docker Compose

## Project Structure

```text
ThodarCare/
├── src/
├── public/
├── server.ts
├── package.json
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .gitignore
├── .env.example
└── README.md
```

## Run with Docker

### Prerequisites

- Docker
- Docker Compose

### Start the application

Clone the repository:

```bash
git clone https://github.com/AbielaMaria/ThodarCare.git
cd ThodarCare
```

Build and start:

```bash
sudo docker-compose up -d --build
```

Open the application:

```text
http://localhost:3000
```

The application uses HTTPS automatically when valid SSL certificates are provided through the configured certificate mount. Otherwise, it falls back to HTTP.

### Stop the application

```bash
sudo docker-compose down
```

### View application logs

```bash
sudo docker-compose logs -f thodarcare
```

## Environment Configuration

The application is designed to start without API credentials so that the main interface can be evaluated in Demo Mode.

For AI-powered features, configure the required environment variables using `.env.example` as a reference.

Do not commit API keys, `.env` files, or private SSL certificates to GitHub.

## Port Configuration

The Docker Compose configuration exposes:

```yaml
ports:
  - "3000:3000"
```

The application is accessible on port `3000`.

## Hackathon Submission

**Project:** ThodarCare

**Repository:** https://github.com/AbielaMaria/ThodarCare

**Objective:** Improve healthcare referral coordination and continuity of care through multilingual voice-first technology.
### Demo Mode

ThodarCare supports a Demo Mode that allows users to explore the application's interface and healthcare coordination workflows without configuring paid AI API credentials.

In Demo Mode:
- Voice input uses the browser's built-in SpeechRecognition API where supported.
- Voice responses use the browser's speechSynthesis API.
- Simulated local rules generate demonstration responses and workflow outputs.
- All simulated content is explicitly labelled as Demo Mode output.

**Note:** Demo Mode is intended for demonstration and evaluation purposes. It does not provide actual AI-powered clinical analysis or real healthcare service integration. Configure the required API credentials to enable supported AI-powered features.

