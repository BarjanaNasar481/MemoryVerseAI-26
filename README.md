# MemoryVerse.AI — Intelligent Second Brain & Digital Twin Companion 🧠⚡

> **MemoryVerse.AI** is an AI-powered student & engineer career identity platform that transforms academic certificates, GitHub projects, hackathon awards, and transcripts into a **verified Second Brain Knowledge Graph**, an **AI Digital Twin**, an **Interview Simulator**, and a **Dynamic Web Portfolio**.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![NodeJS](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Google_Gemini_AI-8E75B2?style=for-the-badge&logo=google&logoColor=white)

---

## ✨ Key Features

### 1. 📥 AI Document & GitHub Repository Parser (OCR)
- Upload degree certificates, transcripts, Coursera/AWS certificates, or GitHub repository links.
- Uses **Google Gemini 2.5 AI** to automatically extract skills, issuing organizations, dates, and technology tags with authenticity verification scores.

### 2. 🕸️ Interactive Knowledge Graph Visualizer
- Dynamic force-directed skill node graph connecting **Skills, Certificates, Projects, Internships, and Hackathons**.
- Visualizes cluster density, depth of knowledge, and skill connection pathways in real-time.

### 3. 🎙️ AI Technical Mock Interview Simulator
- Simulates realistic job interviews tailored specifically to the candidate's verified skills and project history.
- Provides dynamic question streams, rubric ratings (Technical Accuracy, Communication, Problem Solving), and constructive feedback.

### 4. 🌐 Dynamic Portfolio & Printable Resume Generator
- Auto-generates a recruiter-ready personal portfolio website with customizable color palettes.
- Features one-click HTML/React snippet copying and an ATS-friendly printable PDF resume layout.

### 5. 🤖 AI Digital Twin & Persona Chat
- An interactive AI clone trained on the user's verified memory graph.
- Recruiters or peer collaborators can converse with the candidate's Digital Twin to query project details, technical competence, and career timeline.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Canvas API
- **Backend**: Express.js custom server (`server.ts`)
- **AI Engine**: `@google/genai` TypeScript SDK (Google Gemini 2.5 Flash)
- **Database & Persistence**: Google Cloud Firebase Firestore with custom security rules (`firestore.rules`), supplemented by local state caching
- **Build Tooling**: Vite & `esbuild` for production CommonJS server packaging

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: `v18.x` or higher
- **npm** or **bun** / **yarn**
- **Gemini API Key** (optional for local mock mode, required for live AI document extraction & interview evaluation)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/memoryverse-ai.git
   cd memoryverse-ai
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the project root (see `.env.example`):
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key_here
   ```

4. **Firebase Configuration (Optional):**
   Firebase Firestore settings are configured in `firebase-applet-config.json`. Update this file with your own Firebase Project credentials if hosting independently:
   ```json
   {
     "projectId": "your-firebase-project-id",
     "firestoreDatabaseId": "(default)",
     "apiKey": "your-api-key",
     "authDomain": "your-app.firebaseapp.com"
   }
   ```

---

## 💻 Running the App

### Development Mode
Runs both the Express API backend and Vite client server concurrently on `http://localhost:3000`:
```bash
npm run dev
```

### Production Build
Builds client static assets with Vite and bundles `server.ts` into a CommonJS production bundle using `esbuild`:
```bash
npm run build
npm start
```

---

## 📁 Directory Structure

```
├── server.ts                  # Express server & Gemini API proxy handlers
├── firestore.rules            # Firebase Firestore Security Rules
├── firebase-blueprint.json    # Firestore collection schema configuration
├── .env.example               # Template environment variables
├── src/
│   ├── App.tsx                # Main Application Shell & State Router
│   ├── main.tsx               # Client entrypoint
│   ├── types.ts               # Shared TypeScript Data Interfaces
│   ├── components/
│   │   ├── SplashScreen.tsx          # Full-screen intro & profile switch modal
│   │   ├── Navbar.tsx                # Header bar & backend sync status pill
│   │   ├── MemoryInsightsBanner.tsx  # Executive memory analytics dashboard
│   │   ├── FeedView.tsx              # Document feed & AI upload trigger
│   │   ├── KnowledgeGraphView.tsx    # Interactive canvas force-graph
│   │   ├── InterviewSimulatorView.tsx# AI Technical Mock Interviewer
│   │   ├── PortfolioResumeView.tsx   # Recruiter web portfolio & printable resume
│   │   ├── DigitalTwinAndChatView.tsx# AI Candidate Digital Twin
│   │   └── AIUploadModal.tsx         # Document OCR modal
│   ├── data/
│   │   ├── initialDemoProfile.ts     # Alex Chen sample profile
│   │   └── mayaLinProfile.ts         # Maya Lin sample profile
│   ├── lib/
│   │   └── firebase.ts               # Firebase Firestore initialization
│   └── services/
│       └── apiService.ts             # Backend & Firestore synchronization service
└── public/                    # Static assets
```

---

## 🔒 Security & Firestore Rules

MemoryVerse.AI uses default-deny Firestore security rules located in `firestore.rules`.
To deploy rules using Firebase CLI:
```bash
firebase deploy --only firestore:rules
```

---

## 🤝 Contributing

Contributions are welcome!
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
