# OmniTeacher & Creator

OmniTeacher is a real‑time, interactive AI tutor and content creator. It understands every academic subject, professional career field, skill, and syllabus.

## Features

- **Real-time Knowledge**: Integrated Google Search for up-to-date information and news.
- **Simplification**: Explains complex topics with analogies and stories.
- **Visual Creation**: Generates Mermaid.js diagrams and mind maps.
- **Syllabus Navigator**: Helps create study plans and navigate curricula.
- **Creator Mode**: Generates quizzes, cheat sheets, and summaries.

## Tech Stack

- **Frontend**: React, Tailwind CSS, Mermaid.js, Motion.
- **Backend**: Node.js, Express.
- **AI**: Gemini 3 Flash with Google Search tool.

## How to Run

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Set Environment Variables**:
   Create a `.env` file or set the following in your environment:
   - `GEMINI_API_KEY`: Your Google AI Studio API key.

3. **Start Development Server**:
   ```bash
   npm run dev
   ```

4. **Build for Production**:
   ```bash
   npm run build
   npm start
   ```

## Deployment

This app is ready for deployment on platforms like Render, Vercel, or Cloud Run.
- The `server.ts` handles both API routes and serving the static frontend in production.
- Ensure `NODE_ENV=production` is set in your production environment.
