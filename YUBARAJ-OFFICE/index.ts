import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "Login required" }, 401);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: auth } } },
  );
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return json({ error: "Invalid session" }, 401);

  const apiKey = Deno.env.get("IMGBB_API_KEY");
  if (!apiKey) return json({ error: "Image service is not configured" }, 503);

  const form = await req.formData();
  const image = form.get("image");
  if (!(image instanceof File)) return json({ error: "Image file is required" }, 400);
  if (image.size > 5 * 1024 * 1024) return json({ error: "Maximum image size is 5 MB" }, 413);
  if (!image.type.startsWith("image/")) return json({ error: "Only image files are accepted" }, 415);

  const upload = new FormData();
  upload.append("image", image);
  const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
    method: "POST", body: upload,
  });
  const result = await response.json();
  if (!response.ok || !result?.success || !result?.data?.url) {
    return json({ error: "ImgBB upload failed" }, 502);
  }
  return json({ url: result.data.url, delete_url: result.data.delete_url ?? null });
});
