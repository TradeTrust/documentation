---
id: ai-template-files
title: Using AI generated template
sidebar_label: Using AI generated template
---

# Using AI generated template

The [AI Template Generator](https://ref.tradetrust.io/ai-template-generator) on the TradeTrust website turns a scanned document into a downloadable zip. This page is what to do with that zip: what the four files are, how to fill them, and how to embed the template in a W3C Verifiable Credential.

The embedding step is the [inline HTML renderer](/docs/how-tos/inline-html-renderer/overview). You do not host a renderer for this template. You compress the HTML and CSS, attach them with `DocumentBuilder.inlineTemplate()`, keep a URL `renderMethod` as a fallback, and include `/renderMethod` in the mandatory pointers when you sign.

:::caution Beta
The inline HTML renderer currently ships only on the `@trustvc/trustvc@beta` tag — it is not yet in `latest`. Install with `npm install @trustvc/trustvc@beta`, and expect APIs to change before the stable release.
:::

:::note
This applies to W3C Verifiable Credentials only. OpenAttestation documents cannot carry an inline template. See [Overview — Not for OpenAttestation documents](/docs/how-tos/inline-html-renderer/overview#security-model).
:::

## What you download

The zip is named `{document-type}-template.zip`. It contains four files. The session on the website is not saved; this download is the only copy.

| File | Role |
| --- | --- |
| `{document-type}.template.html` | Markup for the page. Fields bind with `data-field` (text) and `data-field-src` (images). There are no `<style>` or `<link>` tags. |
| `{document-type}.template.css` | Stylesheet for that markup. Images in CSS are `data:image` URLs. |
| `credentialSubject.json` | One object, `credentialSubject`. Each property name matches a binding in the HTML. Each value is `{ "key", "value" }`: `key` is the printed label, `value` is empty so you can fill it. |
| `context.json` | JSON-LD `@context` for those field names. Host it or pass it into `DocumentBuilder`. |

The HTML and CSS are already in the shape `compressTemplate({ templateName, html, css })` expects. You do not rewrite bindings to use the inline renderer — that is what the generator produced.

## How issuers typically use it

1. Generate a template on the TradeTrust website and download the zip.
2. Fill each `value` in `credentialSubject.json` with the text (or `data:image` URL) that should appear on this issuance.
3. Compress the HTML and CSS, attach them as an inline template, and keep a URL renderer as a fallback.
4. Sign so `/renderMethod` cannot be dropped from a derived copy.
5. Verify and view as in the [inline HTML renderer tutorial](/docs/tutorial/inline-html-renderer).

## 1. Fill the credential subject

`credentialSubject.json` looks like this after download:

```json
{
  "credentialSubject": {
    "exporterName": { "key": "Name", "value": "" },
    "institutionSeal": { "key": "Seal", "value": "" }
  }
}
```

Put the issued text in `value`. An image field takes the same `data:image/...;base64,...` URL used on the `<img>`. `key` is the label from the paper document; it is not a `data-field` name.

`DocumentBuilder.credentialSubject()` takes the field values, not the `{ key, value }` pairs:

```ts
const archive = JSON.parse(fs.readFileSync("credentialSubject.json", "utf8"));
const subject = Object.fromEntries(
  Object.entries(archive.credentialSubject).map(([name, field]) => [name, field.value]),
);
// subject.exporterName === "Treasury Wine Estates"
```

Bindings are flat. `data-field="exporterName"` reads `subject.exporterName`, not a nested path. That is the same rule as [Using Any Template](/docs/how-tos/inline-html-renderer/using-any-template#limitations-to-keep-in-mind).

## 2. Embed with the TrustVC SDK

Obtain `didKeyPairs` from the [DID:WEB guide](/docs/how-tos/issuer/did-web/) before you sign.

```ts
import fs from "fs";
import { DocumentBuilder, compressTemplate } from "@trustvc/trustvc";

const templateName = "certificate-of-origin";
const html = fs.readFileSync(`${templateName}.template.html`, "utf8");
const css = fs.readFileSync(`${templateName}.template.css`, "utf8");
const context = JSON.parse(fs.readFileSync("context.json", "utf8"));

const compressed = await compressTemplate({ templateName, html, css });

const builder = new DocumentBuilder(context)
  .credentialSubject(subject)
  // Pair a URL renderer for older viewers. generic-templates.tradetrust.io only
  // displays catalog names (CHAFTA_COO, INVOICE, BILL_OF_LADING_CARRIER, …).
  // An AI-generated layout is not in that catalog, so this entry is a placeholder:
  // fallback viewers will not show this document unless you host a renderer for it.
  .renderMethod({
    id: "https://generic-templates.tradetrust.io",
    type: "EMBEDDED_RENDERER",
    templateName,
  })
  .inlineTemplate(compressed);

const signed = await builder.sign(didKeyPairs, "ecdsa-sd-2023", {
  mandatoryPointers: ["/renderMethod"],
});
```

What this is doing:

- **`compressTemplate({ templateName, html, css })`** — gzip + base64url of the three strings. The credential stores that string, not the raw HTML. That `templateName` is a label on the inline entry; it does not have to match the generic-templates catalog.
- **`.renderMethod({ ... EMBEDDED_RENDERER })`** — a URL entry so older viewers have something to open. Pairing the two entries is required; see [Keep a Fallback](/docs/how-tos/inline-html-renderer/using-any-template#3-keep-a-fallback). It only *displays* the document when `id` is a renderer that implements this layout, and `templateName` is a name that renderer knows. The generic-templates catalog is listed in [Using Generic Templates](/docs/how-tos/decentralized-renderer/using-generic-templates).
- **`.inlineTemplate(compressed)`** — adds the `INLINE_HTML_TEMPLATE` entry after the URL entry. Pass only a `compressTemplate()` string.
- **`mandatoryPointers: ["/renderMethod"]`** — for `ecdsa-sd-2023` and `bbs-2023`, this keeps both the inline template and the fallback URL in every derived copy.
- **`didKeyPairs`** — the key pair from DID:WEB setup. `DocumentBuilder.sign` sets `issuer` from that key.

Host `context.json` if other systems need to resolve the terms. Passing the downloaded object into `DocumentBuilder` is enough to sign locally. See [Working with Contexts](/docs/how-tos/contexts).

## 3. Sign so `/renderMethod` stays in the proof

Do not use `trustvc w3c-sign` for an inline template. The CLI cannot set `mandatoryPointers`, so a holder could derive a copy that drops `renderMethod`.

Sign with either:

```ts
await builder.sign(didKeyPairs, "ecdsa-sd-2023", {
  mandatoryPointers: ["/renderMethod"],
});
```

or `signW3C(unsigned, didKeyPairs, "ecdsa-sd-2023", { mandatoryPointers: ["/renderMethod"] })`.

If you serialize the builder for another tool, set `issuer` first. `builder.toString()` does not add it — `DocumentBuilder.sign` does, from the key. Without `issuer`, `signW3C` receives an incomplete credential:

```ts
const unsigned = JSON.parse(builder.toString());
unsigned.issuer = didKeyPairs.controller; // DID from the DID:WEB guide
```

## 4. Change the template later

Edit the HTML or CSS, run `compressTemplate` again, call `.inlineTemplate()` on a new unsigned document, and sign again. The signed proof covers the compressed template: swapping in different HTML after signing fails verification.

To change a field name, keep the HTML `data-field`, the `credentialSubject` property, and the term in `context.json` in sync.

## See also

- [Inline HTML Renderer — Overview](/docs/how-tos/inline-html-renderer/overview) — pipeline, fallback, and security model
- [Using Any Template](/docs/how-tos/inline-html-renderer/using-any-template) — same `compressTemplate` / `inlineTemplate` steps when you write the HTML yourself
- [Inline HTML Renderer Tutorial](/docs/tutorial/inline-html-renderer) — verify, render, and print after signing
- [Working with Contexts](/docs/how-tos/contexts) — hosting the `@context` from `context.json`
