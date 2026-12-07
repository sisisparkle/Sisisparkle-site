// Decap CMS login, step 1 (Cloudflare Pages Function at /api/auth)
// Sends the editor to GitHub to sign in. Needs GITHUB_CLIENT_ID set in the
// Cloudflare Pages project (Settings → Variables and Secrets).
export async function onRequest({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) {
    return new Response("GITHUB_CLIENT_ID is not set in Cloudflare.", { status: 500 });
  }
  const url = new URL(request.url);
  const state = crypto.randomUUID();
  const github = new URL("https://github.com/login/oauth/authorize");
  github.searchParams.set("client_id", String(env.GITHUB_CLIENT_ID).trim());
  github.searchParams.set("redirect_uri", `${url.origin}/api/callback`);
  github.searchParams.set("scope", "repo,user");
  github.searchParams.set("state", state);

  return new Response(null, {
    status: 302,
    headers: {
      Location: github.toString(),
      // remembered for a few minutes so the callback can check it's the same login
      "Set-Cookie": `decap_oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      "Cache-Control": "no-store",
    },
  });
}
