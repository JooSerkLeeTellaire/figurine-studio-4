# Figurine Studio — User Guide

Figurine Studio is a browser-based tool that generates collectible figurine concept images and retail packaging mockups using AI image generation. This guide walks you through getting set up and getting the most out of every feature.

---

## Table of Contents

1. [What You Need Before You Start](#1-what-you-need-before-you-start)
2. [Setting Up Your API Keys](#2-setting-up-your-api-keys)
3. [Understanding the Costs](#3-understanding-the-costs)
4. [Generating a Figurine](#4-generating-a-figurine)
5. [Generating Packaging](#5-generating-packaging)
6. [Refining and Tweaking Outputs](#6-refining-and-tweaking-outputs)
7. [Saving Your Work](#7-saving-your-work)
8. [Tips for Better Results](#8-tips-for-better-results)
9. [Troubleshooting](#9-troubleshooting)

---

## 1. What You Need Before You Start

Figurine Studio runs entirely in your web browser — nothing to install. You will need:

- A **modern web browser**: Google Chrome, Microsoft Edge, Firefox, or Safari (recent versions). Internet Explorer will not work.
- A **Fal.ai account and API key** — used for all image generation. Costs approximately $0.08 per image generated.
- An **OpenRouter account and API key** — used to write package copy text. Free-tier models are used; this costs nothing under normal usage.
- An internet connection.

---

## 2. Setting Up Your API Keys

### What is an API key?

An API key is a private password that lets Figurine Studio make requests to Fal.ai and OpenRouter on your behalf. Think of it like a account login token — keep it private and do not share it.

### Getting your Fal.ai key

1. Go to **fal.ai** and create an account if you do not have one.
2. Add a payment method. Fal.ai is a pay-as-you-go service — you are only charged for what you generate. There is no subscription fee.
3. Navigate to **fal.ai/dashboard/keys**.
4. Click **Create key**, give it a name (e.g. "Figurine Studio"), and copy the key. It will look something like `fal_key_abc123...`.
5. Keep this key somewhere safe — Fal.ai will not show it to you again after you close the window. If you lose it, you can create a new one.

**Recommended:** Set a monthly spending limit in the Fal.ai dashboard so you are not surprised by unexpected charges.

### Getting your OpenRouter key

1. Go to **openrouter.ai** and create a free account.
2. Navigate to **openrouter.ai/keys**.
3. Click **Create key**, give it a name, and copy it. It will look like `sk-or-abc123...`.
4. OpenRouter has a free tier that Figurine Studio uses for package copy generation. Under normal usage this costs nothing, but you can add credit if you wish to use paid models.

### Entering your keys in Figurine Studio

When you first open Figurine Studio you will see a setup screen asking for both keys. Paste them into the respective fields and click **Enter Studio**.

Your keys are stored only in your browser's local storage — they never leave your device except when making API calls directly to Fal.ai and OpenRouter. They are not sent to or stored on any other server.

**To update or reset your keys:** click **API Keys** in the top-right corner of the app at any time.

---

## 3. Understanding the Costs

All costs come from Fal.ai image generation. OpenRouter package copy is free.

| Action | Fal.ai calls | Approximate cost |
| --- | --- | --- |
| Generate figurine (Precious Moments brand) | 1 | ~$0.08 |
| Generate figurine (Ichigo brand) | 2 | ~$0.16 |
| Generate packaging (either brand) | 2 | ~$0.16 |
| Refine any image | 1 | ~$0.08 |
| Tweak (canvas editor) | 0 | Free |

A full Ichigo figurine with packaging costs approximately **$0.32**. Pricing may change — check your Fal.ai dashboard for the current rate.

Fal.ai charges are billed to the payment method on your Fal.ai account. You can monitor usage and set spending limits at **fal.ai/dashboard**.

---

## 4. Generating a Figurine

### Step 1 — Describe your character

In the **Character** panel on the left, type a description of the character you want to turn into a figurine. Be specific — the more detail you provide, the better the result.

Good descriptions include:
- The character's name and source (if applicable): *"Harley Quinn from Batman"*
- Costume details: *"red and black jester outfit, domino mask, oversized mallet"*
- Any distinctive features: *"long pigtails, heavy eye makeup"*

You can describe original characters too — just describe what they look like.

**Character limit:** 600 characters. The Generate button will be disabled if the description is too short or does not contain recognisable words — enter a real character description to proceed.

### Step 2 — Describe a pose

Type a pose description in the **Pose** field. The field is pre-filled with a default — you can leave it as-is or replace it with anything you like. Examples:

- *"arms folded, weight shifted onto one foot, slight smirk"*
- *"mid-leap with one arm raised, cape billowing"*
- *"crouching low, ready to spring forward"*
- *"hands on hips, chin up, confident stance"*

Keep it concise — a short phrase describing body language works better than a long paragraph. **Character limit:** 100 characters.

### Step 3 — Describe the base

Type a base description in the **Base** field. The field is pre-filled with a sensible default. You can leave it, clear it entirely, or replace it with a specific theme. Examples:

- *"A thematically appropriate base that suits the character, not complex to manufacture"* (default)
- *"Gotham rooftop with gargoyle detail"*
- *"Enchanted forest floor with mushrooms and roots"*
- *"Neon city street with puddle reflections"*

Clearing the field omits the base instruction entirely and lets the AI decide freely. **Character limit:** 100 characters.

### Step 4 — Choose a brand

**Ichigo** — Japanese anime/chibi style. Large expressive eyes with the proprietary Ichigo teardrop eye design applied in a second AI pass. Matte collector finish.

**Precious Moments** — soft ceramic porcelain style. Matte pastel palette, gentle wholesome aesthetic.

### Step 5 — Choose a style

**Realistic** — a product photograph of a physical figurine on a studio background.

**Artwork** — a character concept illustration or design sketch.

### Step 6 — Upload a style reference (optional)

If you have a reference image that captures the look you want — character art, costume references, a color palette image — drag and drop it onto the Style References panel, or click the panel to browse. The AI will use it to guide the visual style of the figurine. One image or PDF is supported.

**Note for Ichigo brand:** reference images influence the character design only. The Ichigo teardrop eye design is always applied separately regardless of what eyes appear in your reference image.

### Step 7 — Generate

Click **Generate Figurine**. The status panel at the bottom of the screen shows progress. Generation typically takes 30–90 seconds depending on Fal.ai queue times.

For Ichigo brand, you will see two passes: the first generates the figurine body, the second applies the Ichigo eye design.

---

## 5. Generating Packaging

Packaging is an optional second step — you do not need to decide before generating the figurine. Once your figurine is ready, a **Package This Figurine** panel appears in the output area.

This generates three outputs, all built around the same figurine image so they tie together visually:

- **Package Copy** — AI-written headline, tagline, product description, feature bullets, and age rating for the box.
- **Packaging Spec** — a flat cutout design showing all panels of the box laid out, based on the Ichigo Ichie packaging template.
- **Packaging Mockup** — a photorealistic render of the assembled Window Box with the figurine visible through the window.

### Configuring packaging

Before clicking Generate Packaging, set your options in the Package This Figurine panel:

**Package color** — the primary color of the box exterior. Click the color swatch to open a color picker.

**Background color** — the color visible behind the figurine through the window. Defaults to purple.

**Other logos to include** — upload any additional logos (your company logo, licensed property logos, retailer logos, etc.) and they will be placed on the back-bottom panel near the UPC code area, small and subordinate to the Ichigo Ichie branding. Accepts images and PDFs. Up to 4 logo references.

### Regenerating packaging

If you want to try different colors or logos, adjust the settings and click **Regenerate Packaging**. The figurine is not regenerated — only the packaging outputs are replaced.

---

## 6. Refining and Tweaking Outputs

Every image output — the figurine, the packaging spec, and the packaging mockup — can be refined after generation.

### Refine (AI edit)

Type an instruction in the text field below any output image and click **Refine**. The AI will edit the image according to your instruction. Examples:

- *"change the armor to gold"*
- *"add a cape"*
- *"make the background darker"*
- *"make the headline text larger"*
- *"add a foil effect to the logo"*

Each refinement costs one Fal.ai call (~$0.08). You can refine the same image multiple times. Press **Enter** to submit without clicking the button.

### Tweak (canvas editor)

Click **◈ Tweak** on any output image to open the canvas editor. This lets you make manual adjustments — cropping, brightness, contrast, and other basic edits — without spending an API call. Click **Accept Changes** to save the result.

Tweaking is free. The adjusted image is uploaded to Fal.ai storage so it can be used in subsequent refinements.

---

## 7. Saving Your Work

Click **↓ Save** on any output image to open it in a new browser tab at full resolution. From there, right-click and choose **Save image as…** to download it.

Figurine Studio does not store your generated images — they are hosted temporarily on Fal.ai's servers. Download anything you want to keep before closing or refreshing the page.

---

## 8. Tips for Better Results

**Be specific in your character description.** Vague descriptions produce generic results. Name the character, describe the costume details, mention any distinctive props or features.

**Precious Moments works well for soft, wholesome characters.** Ichigo works well for anime-style characters with strong costume designs.

**The pose field gives you full control.** Type any pose that suits your character — a brief phrase describing body language and energy works best. The pre-filled default is a good starting point if you have no preference.

**Use the Base field to ground the character in their world.** The default produces a simple thematically appropriate base. Replace it with something specific — a rooftop, a forest floor, a neon street — to tie the figurine to a particular setting. Clear the field to let the AI decide freely.

**Style references make a significant difference.** If you have official art or costume references, uploading them produces much more accurate results than description alone.

**Refine iteratively, not all at once.** Make one specific change per refinement rather than asking for multiple changes in a single instruction. The AI handles focused edits more reliably.

**If results are not what you expected, generate again.** AI image generation has inherent variability — the same prompt can produce different results each time. If one result misses, try again before making prompt changes.

**For packaging, set your colors before clicking Generate Packaging.** You can regenerate packaging with new colors, but each regeneration costs two Fal.ai calls.

---

## 9. Troubleshooting

**The Generate button is disabled even though I typed a description.**
The app requires a meaningful description of at least 4 characters containing recognisable words. Check that you have not accidentally left a placeholder or test string in the field.

**The app shows "Status unavailable" in the top bar.**
This indicates Fal.ai's status page could not be reached. This does not necessarily mean the service is down — try generating and see if it works.

**Generation fails with an error message.**
- Check that your Fal.ai key is valid and your account has credit.
- Check the Fal.ai service status at **status.fal.ai**.
- If the queue position stays very high for a long time, Fal.ai may be experiencing high demand. Try again later.

**Package copy generation fails.**
OpenRouter's free-tier models are sometimes rate-limited during peak hours. The app automatically tries several models in sequence. If all fail, wait a few minutes and try again.

**My API keys are being rejected.**
- Make sure you copied the full key including any prefix (`fal_key_...` or `sk-or-...`).
- Check that the key has not been deleted or revoked in your Fal.ai or OpenRouter dashboard.
- Click **API Keys** in the top-right corner to re-enter your keys.

**The figurine looks nothing like the character I described.**
- Add more specific costume and appearance details to your description.
- Upload reference images — these have a much stronger effect on the result than text description alone.

**The Ichigo eye design is not applying correctly on a masked character.**
Fully masked characters (like Spiderman or Venom) require the AI to replace the iconic mask lenses with the Ichigo teardrop design. Results can vary — try refining with an instruction like *"apply the Ichigo teardrop eye shape to the mask lenses, erase the existing lens design completely"*.

**I accidentally closed the browser and lost my generated images.**
Unfortunately generated images cannot be recovered once the browser session is closed. Always download images you want to keep using the **↓ Save** button.
