# WanderLux Travel Agency – Website

A responsive, multi-page website for **WanderLux Travel Agency**, built with semantic HTML5, CSS3 and vanilla JavaScript (no frameworks).

## Pages

| Page | File | Key features |
|------|------|--------------|
| Home | `index.html` | Rotating hero banner of featured destinations (auto-play, pause, arrows, dots, swipe, keyboard), agency introduction, animated stats, services overview, popular packages, "how it works" |
| Destinations & Services | `destinations.html` | Holiday Packages, Guided Tours, Flights & Hotels, Honeymoon Specials; 13 destinations with a JavaScript filter |
| Trip Cost Calculator | `calculator.html` | Destination, travellers, days, travel style (Budget / Standard / Luxury), optional extras and budget check; itemised breakdown; rates table |
| Appointment Request | `appointment.html` | Name, Email, Phone, Preferred Date, Message (+ optional time and meeting type); validation; sends email |
| About Us | `about.html` | Story, mission & vision, customer service values, travel consultants |
| Contact | `contact.html` | Address, phone, email, opening hours, Google map, general contact form (sends email), FAQ |

## Folder structure

```
wanderlux-website/
├── index.html, destinations.html, calculator.html,
│   appointment.html, about.html, contact.html
├── css/
│   └── style.css        – all styles (mobile-first, CSS custom properties)
├── js/
│   ├── main.js          – navigation, scroll animations, counters, slider, filter
│   ├── validation.js    – reusable form validation (all three forms)
│   ├── calculator.js    – trip cost rates and calculation logic
│   └── forms.js         – EmailJS sending for appointment & contact forms
└── images/              – photos (Unsplash) and favicon.svg
```

## Trip cost formula

```
Total = ((Daily rate × Travellers × Days) + (Room rate × Rooms × Days)) × Style multiplier + Extras
Rooms = travellers ÷ 2 (rounded up)   Multipliers: Budget 0.75, Standard 1.0, Luxury 1.6
```

Example from the brief: 2 travellers, Bali, 5 days, Standard →
(150 × 2 × 5) + (190 × 1 × 5) = **$2,450** – "Estimated cost for 2 travellers to Bali for 5 days: $2,450 – Standard Travel Package."

Rates live in one place, the `DESTINATIONS` object at the top of `js/calculator.js`.

## Setting up email sending (EmailJS) – about 10 minutes

The Appointment and Contact forms send real emails using [EmailJS](https://www.emailjs.com/) (free plan: 200 emails/month).
Until you add your keys, the forms still work: they open the visitor's email app with the message pre-filled.

1. Create a free account at https://www.emailjs.com/.
2. **Email Services → Add New Service** → choose Gmail (or another provider) → connect your inbox. Copy the **Service ID**.
3. **Email Templates → Create New Template**. Set:
   - **Subject:** `{{subject}}`
   - **Reply To:** `{{reply_to}}`
   - **Content:**
     ```
     New {{form_type}} from the WanderLux website

     Name: {{from_name}}
     Email: {{reply_to}}
     Phone: {{phone}}
     Preferred date: {{preferred_date}}
     Preferred time: {{preferred_time}}
     Meeting type: {{consultation_type}}

     Message:
     {{message}}
     ```
   Save it and copy the **Template ID**.
4. **Account → General** → copy your **Public Key**.
5. Open `js/forms.js` and replace the three placeholders:
   ```js
   const EMAILJS_CONFIG = {
     publicKey: 'YOUR_PUBLIC_KEY',
     serviceId: 'YOUR_SERVICE_ID',
     templateId: 'YOUR_TEMPLATE_ID'
   };
   ```
6. Submit the contact form on your site and check your inbox.

## Running locally

Open `index.html` in a browser, or (recommended) use the **Live Server** extension in VS Code: right-click `index.html` → *Open with Live Server*.

## Deploying (free hosting)

**Netlify (easiest):** go to https://app.netlify.com/drop and drag the whole `wanderlux-website` folder onto the page. You get a live URL in seconds.

**GitHub Pages:**
1. Create a new public repository on GitHub and upload all files in this folder (so `index.html` is at the top level).
2. Go to **Settings → Pages**, set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)`, then **Save**.
3. Your site will be live at `https://<your-username>.github.io/<repository-name>/` within a minute or two.

## Accessibility & SEO checklist

- Semantic landmarks (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`), one `h1` per page, logical heading order
- Skip link, visible focus styles, keyboard-operable menu, slider and filters
- Every image has descriptive `alt` text (decorative banners use `alt=""`)
- Every form field has a `<label>`; errors are linked with `aria-describedby` and `aria-invalid`
- Colour contrast meets WCAG AA; animations respect `prefers-reduced-motion`; slider can be paused
- Unique `<title>` and meta description on every page, Open Graph tags, and `TravelAgency` structured data on the home page

## Credits

- Photography: [Unsplash](https://unsplash.com) (Unsplash License)
- Icons: [Font Awesome 6](https://fontawesome.com) (free)
- Fonts: Playfair Display and Poppins via [Google Fonts](https://fonts.google.com)
- Email delivery: [EmailJS](https://www.emailjs.com)
- WanderLux is a fictional business created for the ICT502 assessment; the address, phone number and staff are fictional.
