<div align="center">

# ✨ Draftly

### Your blog draft, ready in minutes.

An AI-powered full-stack blog generator. Enter a topic, tone, audience and length, and watch a structured Markdown post stream onto the page word by word.

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Redux](https://img.shields.io/badge/Redux_Toolkit-764ABC?style=for-the-badge&logo=redux&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)

<!-- [**Live Demo**](<your-vercel-link>) ·  -->
[**Report a Bug**](https://github.com/Shahwaz9305/draftly-ai-blog-generator/issues) · [**Request a Feature**](https://github.com/Shahwaz9305/draftly-ai-blog-generator/issues)

</div>

---

## 📸 Screenshots

| Generate | Posts | Post view & editor |
| :---: | :---: | :---: |
| ![Generate](docs/generate.png) | ![Posts](docs/posts.png) | ![Post view](docs/postview.png) |

<!-- > Add your screenshots to a `docs/` folder and the table above will display them. -->

---

## 🚀 Features

- **Live streaming generation**: the post appears word by word using Server-Sent Events, with a **Stop** button to cancel at any time.
- **Controlled output**: choose topic, tone, audience and length (300 to 1500 words) with presets and quick-pick chips.
- **Structured Markdown posts**: one H1 title, introduction, H2 sections and a conclusion, rendered live.
- **Post management**: list, debounced search, draft/published filters with counts, edit, publish/unpublish, copy Markdown and delete with confirmation.
- **Editor**: Write and Preview tabs for editing any generated post.
- **Secure authentication**: JWT auth, bcrypt-hashed passwords, protected and guest-only routes, automatic logout on an expired token.
- **Private by design**: every post query is scoped to the logged-in user, so users can never read or change each other's posts.
- **Resilient AI integration**: retries with exponential backoff on `503`/`429`, request timeouts, safe response parsing, and cancellation of the LLM call when the client disconnects.
- **Polished UX**: loading skeletons, progress bar, offline banner, friendly error messages and reduced-motion support.

---

## 🧱 Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React (Vite), Redux Toolkit, React Router, Axios, react-markdown, Tailwind CSS v4, lucide-react |
| Backend | Node.js, Express 5, Mongoose, bcryptjs, jsonwebtoken, express-rate-limit, cors |
| Database | MongoDB (local for development, MongoDB Atlas for production) |
| AI | Google Gemini API through its OpenAI-compatible endpoint (plain `fetch`, no SDK) |
| Deployment | Vercel (client), Render (server), MongoDB Atlas |

---

## 🏗️ How Streaming Works

```
Browser ──POST /api/posts/generate-stream──▶ Express ──stream: true──▶ Gemini
   ▲                                            │                          │
   └──── SSE: chunk / chunk / ... / done ◀──────┴──── delta tokens ◀───────┘
```

1. The server validates input and applies the rate limit **before** opening the stream, so those errors are normal JSON responses.
2. Gemini's streamed tokens are forwarded to the browser as SSE messages: `chunk`, `done` (with the saved post) or `error`.
3. The browser reads the stream with `fetch` and a stream reader. `EventSource` can't send an `Authorization` header or use POST.
4. If the user presses **Stop** or closes the tab, the server aborts the Gemini request and nothing is saved.

---

## 📁 Project Structure

```
draftly-ai-blog-generator/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── api/             # axios instance, SSE stream reader
│       ├── components/      # Navbar, Logo, ProtectedRoute, ConfirmDialog, ...
│       ├── pages/           # Login, Register, Generate, Posts, PostView
│       └── store/           # Redux Toolkit (auth, posts)
└── server/                  # Express API
    └── src/
        ├── config/          # MongoDB connection
        ├── middleware/      # JWT auth, rate limiter
        ├── models/          # User, Post
        ├── routes/          # auth, posts
        └── services/        # llm (Gemini), prompt, input validation
```

---

## 🔌 API Reference

All `/api/posts` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Log in and receive a JWT (valid 7 days) |
| `POST` | `/api/posts/generate` | Generate and save a post (non-streaming) |
| `POST` | `/api/posts/generate-stream` | Generate with Server-Sent Events streaming |
| `GET` | `/api/posts?search=` | List your posts, newest first, with optional title search |
| `GET` | `/api/posts/:id` | Get one post |
| `PUT` | `/api/posts/:id` | Update title, content or status |
| `DELETE` | `/api/posts/:id` | Delete a post |
| `GET` | `/api/health` | Health check |

---

## ⚙️ Getting Started

### Prerequisites

- Node.js 20 or newer
- MongoDB running locally, or a MongoDB Atlas connection string
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the repository

```bash
git clone https://github.com/Shahwaz9305/draftly-ai-blog-generator.git
cd draftly-ai-blog-generator
```

### 2. Set up the server

```bash
cd server
npm install
```

Create `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/blog-generator
JWT_SECRET=replace_with_a_long_random_string
LLM_API_KEY=your_gemini_api_key
LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
LLM_MODEL=your_gemini_flash_model_id
CLIENT_URL=http://localhost:5173
```

```bash
npm run dev
```

### 3. Set up the client

```bash
cd ../client
npm install
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev
```

Open **http://localhost:5173**, create an account and generate your first post.

---

## 🌍 Deployment

| Service | Settings |
| --- | --- |
| **MongoDB Atlas** | Free cluster, database user, network access, connection string |
| **Render** (server) | Root directory `server`, build `npm install`, start `npm start`, add the server env vars and set `CLIENT_URL` to the Vercel URL |
| **Vercel** (client) | Root directory `client`, set `VITE_API_URL` to `<render-url>/api` |

> Render's free tier sleeps after about 15 minutes of inactivity, so the first request can take around a minute.

---

## 🔐 Security Notes

- Passwords are hashed with bcrypt and never returned by the API.
- Every post query filters by the authenticated user's id.
- Input is validated for type and length on every endpoint.
- Generation routes are rate limited per user.
- CORS is restricted to `CLIENT_URL` in production.
- `.env` files are git-ignored. Use `.env.example` as a template.

---

## 🗺️ Roadmap

- [ ] Export posts as `.md` and `.html`
- [ ] Outline-first generation
- [ ] SEO suggestions (meta description, keywords)
- [ ] Version history for posts
- [ ] Custom 404 page

---

## 👨‍💻 Author

**Mohd Shahwaz**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://linkedin.com/in/mohd-shahwaz-441384213)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat&logo=github&logoColor=white)](https://github.com/Shahwaz9305)

If you found this project useful, please consider giving it a ⭐