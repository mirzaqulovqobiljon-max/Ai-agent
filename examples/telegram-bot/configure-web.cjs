// Netlify build: expose only validated public client configuration.
const fs = require("node:fs");
const path = require("node:path");
const url = (process.env.USTOZ_SUPABASE_URL || "").trim();
const key = (process.env.USTOZ_SUPABASE_PUBLIC_KEY || "").trim();
if (!url || !key) {
  console.log("USTOZ AI: both public variables are required; publishing unconfigured demo.");
} else {
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
      !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error("Invalid public Supabase configuration. Never use secret/service_role keys.");
  }
  const file = path.join(__dirname, "web", "lessons.html");
  const source = fs.readFileSync(file, "utf8");
  const urlPlaceholder = 'const URL_VALUE="YOUR_SUPABASE_PROJECT_URL";';
  const keyPlaceholder = 'const PUBLISHABLE_KEY="YOUR_SUPABASE_PUBLISHABLE_KEY";';
  if (!source.includes(urlPlaceholder) || !source.includes(keyPlaceholder)) {
    throw new Error("Client config placeholders not found.");
  }
  fs.writeFileSync(file, source
    .replace(urlPlaceholder, "const URL_VALUE="+JSON.stringify(url)+";")
    .replace(keyPlaceholder, "const PUBLISHABLE_KEY="+JSON.stringify(key)+";"), "utf8");
  console.log("USTOZ AI: public Supabase configuration applied.");
}
