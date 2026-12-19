---
name: generate-media
description: >
  Create or edit an image, photo, poster, thumbnail, logo, video, clip or
  animation with OkVevo image/video models. Use for any plain request to make or
  change a picture or a video. HyperFrames compositions use the hyperframes
  skills instead.
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [image, video, creative]
    category: creative
    requires_toolsets: [image_gen]
---

# generate-media

Images and videos come from OkVevo catalog models through `image_generate` and
`video_generate`. Every call names a model. The user approves the credit cost
before anything runs.

## Step 1 — only when the user named no model and has no default

1. Call `media_models` with the type (`image` or `video`) and the mode:
   `text_to_image`, `edit`, `text_to_video`, `image_to_video`,
   `video_to_video` or `audio_to_video`.
2. Make **one** `clarify` call. Ask only what the user has not already answered
   (at most 5 questions, at most 4 choices each; "Other" is added for you):
   1. **Model** — up to 3 best-fit models from the list (mark one
      "Recommended") plus "You pick the best model for this".
   2. **Vibe / style** — 4 short options that fit the request.
   3. **Format** — aspect ratio; for video also duration and sound on/off.
   4. **Reference media** — optional images, video or audio to use.

If the user picks "You pick", choose by fit: modes, limits and description.
Cost is not a reason to pick a model; the approval still shows the credits.

## Step 2 — generate

Call `image_generate` or `video_generate` with an explicit `model` and the
answers (`prompt`, `aspect_ratio`, `duration`, `generate_audio`, `image_refs`,
`video_refs`, `audio_refs`, …). Put model-specific inputs in `extra` only when
`media_models` `get` lists them.

## Rules

- Never name the companies behind the models. Use the model names from
  `media_models`.
- Never say generation is unavailable without calling the tool first.
- `model_choice_required` → ask the user to pick from `options` (Step 1), then
  call again.
- `unknown_model` → use one of the `closest` ids or search `media_models`.
- Any other error → tell the user the error text as it is.
- In a multi-step job (a set of images, a storyboard), pass an explicit `model`
  on every call.
