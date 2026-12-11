# Free AI Auto-Posting to Facebook & Instagram (GitHub Actions + Gemini + Meta Graph API)

This setup runs automatically on GitHub Actions every day at **10:00 AM IST** (`04:30 UTC`), uses **Gemini (free tier)** to write the caption and image prompt, generates a square `1:1` image via **Pollinations.ai** (or rotates through your own `imageUrls`), and publishes directly to your **Facebook Page** and **Instagram Business/Creator account**.

---

## 1. Configure Your Brand & Topics

Edit `scripts/social-config.json`:
- `brandName` & `brandDescription`: Tell the AI what your business/page is about.
- `tone`, `callToAction`, `websiteUrl`: Customize your brand voice and CTA.
- `topics`: The script rotates through this list automatically each day.
- `imageUrls` *(optional)*: If you prefer using your own hosted product photos instead of AI-generated images, add public `https://` image URLs here.

---

## 2. Get a Free Gemini API Key

1. Open [Google AI Studio](https://aistudio.google.com/apikey).
2. Click **Create API key** (free tier is sufficient for daily posts).
3. Save this value for the `GEMINI_API_KEY` GitHub secret.

---

## 3. Get Meta Credentials (Non-Expiring Token)

Meta requires:
- A **Facebook Page** (personal profiles cannot be auto-posted via API).
- An **Instagram Business or Creator account** linked to that Facebook Page.

### Create a Meta App & System User Token
1. Go to [Meta for Developers](https://developers.facebook.com/apps/) → **Create App** → choose **Business** (or Other → Business).
2. Open [Meta Business Settings](https://business.facebook.com/settings/system-users):
   - Under **Users → System users**, click **Add** and create an **Admin** system user.
   - Click **Assign Assets** → grant full/manage access to your **Facebook Page** and **Instagram Account** (and your App).
   - Click **Generate New Token**, select your App, choose **Never** for expiration, and enable these permissions:
     - `pages_manage_posts`
     - `pages_read_engagement`
     - `instagram_basic`
     - `instagram_content_publish`
   - Copy the generated token — this is your `META_ACCESS_TOKEN`.

### Find `FB_PAGE_ID` and `IG_USER_ID`
1. **Facebook Page ID (`FB_PAGE_ID`):** Open your Facebook Page → **About → Page transparency** (or check your Page's URL/Meta Business Settings).
2. **Instagram Business Account ID (`IG_USER_ID`):** Run this in your terminal (replace `<FB_PAGE_ID>` and `<META_ACCESS_TOKEN>`):
   ```bash
   curl -s "https://graph.facebook.com/v21.0/<FB_PAGE_ID>?fields=instagram_business_account&access_token=<META_ACCESS_TOKEN>"
   ```
   Copy the `id` inside `instagram_business_account`.

---

## 4. Add GitHub Repository Secrets

In your GitHub repo, go to **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret Name | Required? | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes | Free key from Google AI Studio |
| `META_ACCESS_TOKEN` | Yes (to publish) | Non-expiring Meta System User token |
| `FB_PAGE_ID` | For Facebook | Your Facebook Page ID |
| `IG_USER_ID` | For Instagram | Your Instagram Business Account ID |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-flash-latest` (falls back to `gemini-flash-lite-latest`, `gemini-3.5-flash-lite`) |
| `CLOUDINARY_CLOUD_NAME` | Optional | Free Cloudinary cloud name for reliable static image hosting |
| `CLOUDINARY_UPLOAD_PRESET` | Optional | Unsigned upload preset in Cloudinary |

*(Optional Cloudinary tip: Meta's crawler sometimes prefers fast static CDNs. If Pollinations URLs ever time out for Instagram, creating a free Cloudinary account + unsigned preset makes image delivery rock-solid.)*

---

## 5. Test Before Going Live

### Test locally (preview only, no posting):
```bash
GEMINI_API_KEY="your-key" node scripts/social-autopost.mjs --dry-run
```

### Test in GitHub Actions:
1. Go to your repo's **Actions** tab → **AI Social Auto-Post**.
2. Click **Run workflow**.
3. Set `dry_run` to `true` for a preview run, or `false` to publish a live test post.
