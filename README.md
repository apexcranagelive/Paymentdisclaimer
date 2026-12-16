# APEX – Official Payment Notice & Disclaimer Portal (2026–2027)

A static, zero-build, multilingual official payment notice, legal disclaimer, refund policy, and customer safety portal built with HTML5, CSS3, Vanilla JavaScript, and JSON dictionaries—ready for free hosting on **GitHub Pages**.

---

## Key Features

- **Pure Static Architecture**: Zero backend, zero database, zero paid APIs, and zero build tools required for GitHub Pages.
- **Six Dedicated Pages**:
  - `index.html` — Official Payment Notice overview, legal announcement banner, document version/date, and policy previews.
  - `disclaimer.html` — All 12 legal disclosure sections with live keyword search, expand/collapse controls, copy text, print view, TXT export, native share, and non-waiver reading acknowledgement.
  - `payment-notice.html` — 7-point pre-payment verification checklist and safe unconfigured payment notice block.
  - `refund-policy.html` — Detailed refund and cancellation rules explicitly preserving statutory consumer rights.
  - `customer-safety.html` — Six high-contrast red security warning cards protecting users against OTP/PIN/APK/remote-access/impersonation scams.
  - `contact.html` — Configurable official Telegram, WhatsApp, and support email slots (safe unconfigured notice by default) plus complaint submission steps.
- **28 Languages + RTL Support**:
  - English (default), Hindi, Bengali, Tamil, Telugu, Malayalam, Kannada, Marathi, Gujarati, Punjabi, Urdu (RTL), Odia, Assamese, Spanish, French, German, Portuguese, Russian, Arabic (RTL), Chinese, Japanese, Korean, Indonesian, Nepali, Turkish, Vietnamese, Thai, and Italian.
  - Searchable language dropdown persisted in `localStorage` (`apex_lang`), transparent translation notice bar, and automatic English fallback if any key is missing.
- **Dark Charcoal & Crimson Default + Light Mode Toggle**:
  - Persisted via `localStorage` (`apex_theme`), respecting `prefers-reduced-motion` and WCAG AA contrast.

---

## Folder Structure

```text
apex-payment-notice/
├── index.html
├── disclaimer.html
├── payment-notice.html
├── refund-policy.html
├── customer-safety.html
├── contact.html
├── config.json
├── robots.txt
├── sitemap.xml
├── README.md
├── assets/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── language.js
│   │   └── disclaimer.js
│   ├── images/
│   │   ├── apex-logo.png
│   │   ├── apex-logo.jpg
│   │   └── apex-hero-backdrop.jpg
│   └── fonts/
└── translations/
    ├── languages.json
    ├── en.json
    ├── hi.json
    ├── bn.json
    ├── ta.json
    ├── te.json
    └── ... (28 total language JSON files)
```

---

## Configuring Official Contact & Payment Details (`config.json`)

By default, the portal launches in **safe unconfigured notice mode** so no placeholder or invented payment/contact details are displayed.

To enable your verified details, edit **`config.json`** in the root folder:

```json
{
  "brand": "APEX",
  "documentVersion": "v2026.1",
  "lastUpdated": "2026-12-15",
  "effectivePeriod": "2026–2027",
  "payment": {
    "configured": true,
    "recipientName": "Your Verified Business / Account Name",
    "paymentMethod": "Verified UPI / Bank Transfer",
    "instructions": "Verify the exact amount in writing before transferring.",
    "receiptGuidance": "Send your UTR / transaction ID via our official contact channel."
  },
  "contact": {
    "telegramUrl": "https://t.me/your_official_handle",
    "whatsappUrl": "https://wa.me/your_official_number",
    "supportEmail": "support@yourdomain.com",
    "supportHours": "10:00 AM – 7:00 PM IST (Mon–Sat)"
  }
}
```

Leave `"configured": false` and empty strings (`""`) whenever you want the portal to display the official unconfigured notice messages.

---

## Step-by-Step GitHub Upload Instructions

1. **Create a GitHub Account**: Sign in at [github.com](https://github.com) (free plan).
2. **Create a New Repository**:
   - Click the **`+`** icon in the top-right corner and choose **New repository**.
   - Enter a repository name such as `apex-payment-notice`.
   - Set visibility to **Public** (required for free GitHub Pages on standard accounts).
   - Click **Create repository**.
3. **Upload the Website Files**:
   - Option A (Browser Upload):
     - On your new repository page, click **uploading an existing file**.
     - Drag and drop `index.html`, `disclaimer.html`, `payment-notice.html`, `refund-policy.html`, `customer-safety.html`, `contact.html`, `config.json`, `robots.txt`, `sitemap.xml`, `README.md`, and the `assets/` and `translations/` folders.
     - Click **Commit changes**.
   - Option B (Git CLI):
     ```bash
     git init
     git add index.html disclaimer.html payment-notice.html refund-policy.html customer-safety.html contact.html config.json robots.txt sitemap.xml README.md assets translations
     git commit -m "Publish APEX Official Payment Notice & Disclaimer Portal"
     git branch -M main
     git remote add origin https://github.com/<your-username>/apex-payment-notice.git
     git push -u origin main
     ```

---

## GitHub Pages Deployment Instructions

1. Open your repository on GitHub and click **Settings**.
2. In the left sidebar, select **Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Under **Branch**, select **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes for GitHub Pages to publish the site, then refresh the **Pages** settings page to see your live link.

---

## Final Public Website URL Format

Once GitHub Pages finishes publishing, your portal will be live at:

```text
https://<your-github-username>.github.io/<repository-name>/
```

For example:

- Homepage: `https://<your-github-username>.github.io/apex-payment-notice/`
- Disclaimer: `https://<your-github-username>.github.io/apex-payment-notice/disclaimer.html`
- Payment Notice: `https://<your-github-username>.github.io/apex-payment-notice/payment-notice.html`
- Refund Policy: `https://<your-github-username>.github.io/apex-payment-notice/refund-policy.html`
- Customer Safety: `https://<your-github-username>.github.io/apex-payment-notice/customer-safety.html`
- Contact: `https://<your-github-username>.github.io/apex-payment-notice/contact.html`

> Remember to update `<loc>` entries in `sitemap.xml` and `Sitemap:` in `robots.txt` to your final `https://<username>.github.io/<repo>/` URLs once deployed.
