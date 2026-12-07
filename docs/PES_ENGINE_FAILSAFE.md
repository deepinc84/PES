# Platinum's Engine fail-safe

- Native pages, navigation, and the independent instant estimate do not depend on Engine availability. The existing electrical-inspections partial and the noindex Trusted Engine test page are the only approved native paths that ask for an optional overlay. If their lookup fails or publication is off, no Engine content is rendered.
- Engine-created pages check the original trusted-engine.vercel.app API address on every request, without following redirects or serving cached managed content. The page and metadata may share one read per render. A valid absent or disabled route returns 404, while a failed or invalid upstream response is a temporary server error, never a permanent 404. There is no historical content fallback.
- The sitemap is fresh. When Engine is off or unreachable, it serves only the native URLs. Check managed routes for renderability and canonical URL on each release; do not crawl every page inside the public sitemap request.
- The status route reports a temporary connection failure as HTTP 503 and treats a verified intentional disable separately. `PES_ENGINE_ENABLED=false` is a local additional stop after redeployment. Central site disable is respected on the next request. Existing legacy redirects remain in the Next.js configuration.
- Restore the original Engine API origin separately before any production rollout. Do not send the PES key to the roofing hostname. Stage both builds and test health, managed projects and service area pages, native routes, the sitemap and estimate, and simulated Engine disable/transport failure before release.

## Local acceptance test

Run `npm run build` (with no live Engine credential loaded), then `bash tests/pes-engine-http.sh`. The fixture changes Engine state between consecutive requests on the same instance, including recovery after the outage. It makes no live Engine or lead requests. It checks native-page and instant-quote independence, managed 200/404/5xx distinctions, native inspection partial removal, and sitemap fallback.
