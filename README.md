# Prathmesh.id

[Open Prathmesh.id](https://prathmesh-id.vercel.app/) · [Visit my portfolio](https://prathmesh-pm7.vercel.app/)

A digital visiting card for sharing my work in person. Scan the QR code to see my projects, or download the vCard to save my contact details.

[![Preview of Prathmesh Masurkar’s profile card](https://raw.githubusercontent.com/prathmesh-pm7/prathmesh.dev/main/about-me/images/profile-card-preview.jpg)](https://prathmesh-id.vercel.app/)

## How it works

- The [HTML](index.html) links directly to my portfolio, GitHub, LinkedIn, email and phone.
- [Save contact](prathmesh-masurkar.vcf) points to a standard vCard file that a contacts app can import.
- The [QR code](portfolio-qr.png) is a local image. Scanning it opens the portfolio.
- [CSS](styles.css) handles the responsive layout. Save contact and the QR/portfolio links work without JavaScript or a build step. [contact.js](contact.js) adds explicit native sharing or clipboard copying of the public card URL, with a manual selection fallback.

## Preview and customize

Open `index.html` in a browser. Check the layout on a phone and use Tab to move through the links on desktop.

If you adapt the card, update the visible details and photo in `index.html` **and** the fields in `prathmesh-masurkar.vcf`. Changing the portfolio link also requires a new `portfolio-qr.png`. Scan it from a second device and preview the downloaded contact before publishing.

## Security and ownership

This visiting card intentionally exposes its contact card and portfolio links for sharing. It has a small local script for sharing the card URL, no database, tracking, personal-data collection or in-app editing. The live deployment uses an enforced content security policy, clickjacking and MIME-sniffing protection, restricted browser permissions and HTTPS transport. Site changes are made through the owner’s authenticated GitHub/Vercel workflow; public visitors do not need a Google account or an admin role.

## Privacy, terms and app readiness

- [Privacy policy](https://prathmesh-id.vercel.app/privacy.html)
- [Terms & conditions](https://prathmesh-id.vercel.app/terms.html)

You can add the public site to your home screen using a supported browser. It is a web contact card, not a native app; supported browsers can cache it for offline access.

This is a web release, not an Android store release. Before any store submission, validate the packaged Android build on devices, app-specific Data safety declarations, current target SDK/signing and developer account requirements, store content/ratings and the current privacy/terms language. Confirm minimum functionality under [Google Play’s policies](https://support.google.com/googleplay/android-developer/answer/18977446). Review privacy disclosures against actual hosting settings; no Play Store approval is implied.

The card caches named public assets and the vCard after the first online visit. Opening the card and saving a contact work offline; external sites and communications require connectivity. No visitor records are cached.

Copy beside a public contact value copies just the selected email address or number. A selectable text fallback is available if clipboard access is not supported.
