// Decap CMS login, step 2 (Cloudflare Pages Function at /api/callback)
// GitHub sends the editor back here; we swap the one-time code for an access
// token and hand it to the Decap window. Needs GITHUB_CLIENT_ID and
// GITHUB_CLIENT_SECRET set in the Cloudflare Pages project.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookie = request.headers.get("Cookie") || "";
  const saved = (cookie.match(/(?:^|;\s*)decap_oauth_state=([^;]+)/) || [])[1];

  if (!code || !state || state !== saved) {
    return page(url.origin, "error", { message: "Login expired or was interrupted. Please try again." });
  }

  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "decap-cms-login" },
    body: JSON.stringify({
      client_id: String(env.GITHUB_CLIENT_ID || "").trim(),
      client_secret: String(env.GITHUB_CLIENT_SECRET || "").trim(),
      code,
      redirect_uri: `${url.origin}/api/callback`,
    }),
  });
  const data = await res.json().catch(() => ({}));

  if (!data.access_token) {
    return page(url.origin, "error", { message: data.error_description || "GitHub login failed." });
  }
  return page(url.origin, "success", { token: data.access_token, provider: "github" });
}

// Small page that passes the result back to the Decap window that opened the
// login pop-up (only to this site's own origin), then closes itself.
function page(origin, status, content) {
  const msg = JSON.stringify(`authorization:github:${status}:${JSON.stringify(content)}`);
  const html = `<!doctype html><html><body><p>Logging you in…</p><script>
  (function () {
    var origin = ${JSON.stringify(origin)};
    function receive(e) {
      if (e.origin !== origin) return;
      window.opener.postMessage(${msg}, origin);
      window.removeEventListener("message", receive);
      setTimeout(function () { window.close(); }, 200);
    }
    window.addEventListener("message", receive);
    window.opener.postMessage("authorizing:github", origin);
  })();
  </script></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": "decap_oauth_state=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
    },
  });
}
