# Pakistan Awam Help (PAH) v3

PAH v3 adds an automatic solution finder backed by an admin-managed knowledge base.

## What works
- A visitor writes a problem and selects their city/province and language.
- PAH searches approved solution records and returns matching steps, documents, fees (only when entered by admin), official links, contact details and source/verification date.
- If no reliable match exists, PAH says it could not find a verified answer and creates a request for PAH review.
- Admin can add, edit and delete solution records, publish/unpublish them, set source URLs and verification dates, and review requests.
- Admin login uses `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- Upstash Redis persistence is supported. Without Upstash, local `data.json` is used; Render's local filesystem is not guaranteed to persist across deploys/restarts.

## Deploy on Render
1. Upload the extracted project to a new GitHub repository or replace the files in the existing PAH repository.
2. In Render, use the existing web service and connect the repository.
3. Add environment variables:
   - `ADMIN_EMAIL`: your admin email
   - `ADMIN_PASSWORD`: a strong private password
   - `JWT_SECRET`: a long random secret
   - `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`: your Upstash values
4. Deploy. Open the primary URL. Admin page is `/admin.html`.

## Important trust note
The built-in records are starter guidance and must be checked before being relied upon. PAH does not submit applications or guarantee government decisions. Fees, deadlines and eligibility can change. Every record displays its source and last-verified date. Admin should update records when official information changes.

## Automatic matching
The first release uses a server-side matching engine over PAH's approved knowledge base. It does not invent answers or freely browse the internet. This works without a paid AI API key. Later, an AI provider can be connected to improve natural-language understanding, but it must still answer only from approved records.
