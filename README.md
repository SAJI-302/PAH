# Pakistan Awam Help (PAH) — MVP v3

**Tagline:** Masla batao. Hal tak pohancho.

PAH is an independent public-help platform for people across Pakistan. A user describes a problem and PAH searches its approved knowledge base, identifies relevant guidance, and presents practical next steps.

## Important reality check
- This is an MVP, not a government service and not an official government website.
- The built-in knowledge base contains a few starter examples and must be expanded and verified before public launch.
- AI mode is optional. Without `OPENAI_API_KEY`, the app uses keyword-based matching and shows the approved records it found.
- With an API key, the server asks the AI model to explain only the retrieved PAH records. The key stays on the server.
- PAH provides guidance and official links; it does not submit government applications or guarantee outcomes.
- Never upload CNIC scans, passwords, bank details, or sensitive medical documents to this prototype.

## Local run
1. Install Node.js 18 or newer.
2. Extract this ZIP.
3. Open a terminal in this folder.
4. Run `npm install`
5. Copy `.env.example` to `.env` and set a long random `JWT_SECRET` and a strong `ADMIN_PASSWORD`.
6. Run `npm start`
7. Open `http://localhost:3000`

## Render deployment
1. Upload the extracted project to a new GitHub repository.
2. In Render, create a new Web Service and connect that repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables:
   - `JWT_SECRET` = long random secret
   - `ADMIN_EMAIL` = your admin email
   - `ADMIN_PASSWORD` = strong unique password
   - `OPENAI_API_KEY` = optional; leave blank to use basic matching
   - `OPENAI_MODEL` = `gpt-4o-mini`
   - `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` = recommended for persistent data
6. Deploy.

If you use Render's free service without Upstash, local file storage may reset when the service restarts/redeploys. Use Upstash for persistent records.

## Admin
Open `/admin.html` and sign in using `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
Admin can review user requests and public reports, update statuses, and add/edit approved knowledge records.

## Smart Solution System
`POST /api/solve` accepts `{ "problem": "...", "city": "...", "language": "ur" }`.
The server retrieves matching knowledge records first. If OpenAI is configured, it generates a concise answer constrained to those records. Otherwise it returns the matched records and their practical steps.
Unknown or low-confidence cases are escalated to a help request instead of inventing an answer.

## Before public launch
- Verify every source, fee, deadline, phone number, address, and eligibility condition.
- Replace sample directory and knowledge entries with current official records.
- Add privacy policy, terms, abuse reporting, backups, monitoring, and security review.
- Add human support capacity and a process to recheck changing information.
