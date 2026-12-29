/* Signing a new account up to the daily email in the same step (Jacob, 26 Dec 2026). Asked for by ACCOUNT.daily in
   assets/account.js, only after the reader has ticked "Email me each morning" or pressed Sign up in Settings. Runs on Supabase as
   the Edge Function "daily", with "Verify JWT" off, because it checks the sign-in itself. This file is the master copy: after
   changing it, deploy it again in Supabase. Its one secret, BUTTONDOWN_API_KEY, is set in Supabase under Edge Functions → Secrets,
   never here.

   POST {place} with the reader's sign-in token. Answers {ok: true} or {error}.

   The address comes from the account, never from the request, so nobody can sign anyone else up. It has already been proved to be
   theirs (by Google or by our code), so Buttondown is told not to send its own confirmation email. What they agreed to, where and
   when is kept in the subscriber's notes, because UK rules ask for a record of consent. */
const SITE = Deno.env.get("SITE_URL") ?? "https://strivium.app";
const AUTH = Deno.env.get("SUPABASE_URL")! + "/auth/v1/user";
const FORM = "ticked “Email me each morning. One article and one puzzle at 7:30. Unsubscribe any time.”"; // as in assets/join.js
const AGREED: Record<string, string> = {
  article: FORM, puzzle: FORM, today: FORM, player: FORM, talk: FORM,
  settings: "pressed Sign up beside “Daily email. Today’s article and puzzle, each morning”", // as in settings/index.html
};
const OURS = /^(https:\/\/(www\.)?strivium\.app|http:\/\/localhost:\d+)$/;

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": OURS.test(origin) ? origin : SITE, "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
  const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return say(405, { error: "POST only" });
  if (!OURS.test(origin)) return say(403, { error: "only from Strivium" });
  const { place } = await req.json().catch(() => null) ?? {};
  if (typeof place !== "string" || !Object.hasOwn(AGREED, place)) return say(400, { error: "bad request" });
  try {
    const who = await fetch(AUTH, {
      headers: { apikey: req.headers.get("apikey") ?? "", Authorization: req.headers.get("Authorization") ?? "" },
      signal: AbortSignal.timeout(8000),
    });
    if (who.status === 401 || who.status === 403) return say(401, { error: "not signed in" });
    if (!who.ok) throw new Error("checking the sign-in: " + who.status);
    const user = await who.json();
    if (!user.email || !user.email_confirmed_at) return say(403, { error: "address not confirmed" });

    /* "add" also brings back someone who had unsubscribed and has now asked again */
    const r = await fetch("https://api.buttondown.com/v1/subscribers", {
      method: "POST",
      headers: { Authorization: "Token " + Deno.env.get("BUTTONDOWN_API_KEY"), "Content-Type": "application/json", "X-Buttondown-Collision-Behavior": "add" },
      body: JSON.stringify({ email_address: user.email, type: "regular", notes: `Consent ${new Date().toISOString()}, ${place}: ${AGREED[place]}` }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) {
      const why = await r.json().catch(() => ({}));
      throw new Error("Buttondown: " + r.status + " " + (why.code ?? "")); // the code only, so no address is logged
    }
    return say(200, { ok: true });
  } catch (e) {
    console.error(e instanceof Error ? e.message : "failed");
    return say(502, { error: "not added just now" });
  }
});
