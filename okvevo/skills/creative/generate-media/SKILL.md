---
name: generate-media
description: >
  Load for ANY request to create or edit media: an image, photo, picture,
  portrait, poster, thumbnail, logo, video, clip, reel, animation, voiceover,
  speech or audio, or a workflow (motion transfer, ads, cinema, Soul ID), and
  whenever the user names a media model (Seedream, Kling, Veo, Flux, Soul, …).
  HyperFrames compositions use the hyperframes skills instead.
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [image, video, audio, creative]
    category: creative
---

# generate-media

One skill for all OkVevo media. Use exactly these tools:

| Job | Tool |
|---|---|
| Find a model and its credits | `media_models` (`search` by name, `list` by type/mode, `get` for one model's inputs) |
| Image (create or edit) | `image_generate` |
| Video (create, animate an image, edit a clip, sound on/off) | `video_generate` |
| Speech / voiceover audio | `text_to_speech` |
| Workflows (`kind: workflow`) | `media_models` `get`, then `image_generate` or `video_generate` by the workflow's type |
| Check, list or download earlier jobs (never generates) | `media_job` (`status`, `list`, `download`) |

There is no music or sound-effect model; say so instead of improvising.

`media_models`, `media_job`, `image_generate` and `video_generate` may sit
behind tool search. Never search for them: if they are not in your tool list,
call them by exact name through `tool_call`. If you need their full arguments,
make one `tool_describe` call with all four names.

## 1. Pick the model

- The user named a model ("Seedream 5.0", "Kling"): `media_models` `search`
  with that name and the type. One fitting match → use it. Several fitting
  matches (versions or variants such as Pro / Lite / Fast) → ask which one.
- The user named no model: use their default if set; otherwise `media_models`
  `list` with the type and mode (`text_to_image`, `edit`, `text_to_video`,
  `image_to_video`, `video_to_video`, `audio_to_video`) and choose by fit
  (modes, limits, description). Cost is not a reason to pick a model.

## 2. Ask only to resolve real ambiguity

Ask (one `clarify` call) only when you cannot proceed without the answer:
which model or version, a setting the request truly leaves open that changes
the result, or a required input that is missing (source clip, photo). Do not
ask about style, vibe or format the user can already infer from the request;
pick sensible defaults.

Never ask "generate it? it costs X credits". The approval card the tool shows
is the only cost confirmation. When approvals are off, run without asking.

## 3. Generate

Call `image_generate` or `video_generate` with an explicit `model` and the
request (`prompt`, `aspect_ratio`, `resolution`, `duration`, `generate_audio`,
`image_refs`, `video_refs`, `audio_refs`, `start_image`, `end_image`, …).
Write settings the way the user said them ("16:9", "8 seconds", "1080p");
OkVevo checks them. Put model-specific inputs in `extra` only when
`media_models` `get` lists them. In a multi-step job (a set of images, a
storyboard), pass `model` on every call.

- `invalid_setting` → each item in `fields` names a setting, what was given,
  what is `allowed` and a `suggested` value. Ask the user in one `clarify`
  call, then call again. (With approvals off, the tool already took any
  suggestion that costs the same or less and says so in `adjusted`; tell the
  user what changed.)
- `status: pending` → it is still being made and is charged once. Do not
  generate again. Later, `media_job` `status` with the `job_id` shows the
  result.
- Any error that has a `job_id` → the job was already sent and may still
  finish. Do not generate again; check it with `media_job` `status`.
- `network_error` → call again with the same arguments plus the `run_id`
  from the error, so a job that already started is not made twice.
- `submit_unknown` → check `media_job` `list` first; generate again only if
  the job isn't there.
- Stopped → say the tool's message as it is.

## Workflows

1. `media_models` `get` with the id. `inputs.required` lists what must be
   given; `properties` describe each input.
2. Ask in one `clarify` call for every required input the user has not given
   (source clip `video_url`, product or reference photo `image_url` /
   `image_urls`, face photos, …).
3. Pass clips as `video_refs`, photos as `image_refs`, audio as `audio_refs`;
   everything else in `extra` by its field name.
4. Soul ID trains a character from 1+ face photos: put the character name in
   `extra.name`. The result has `character_id`; later Soul image models use it
   as `extra.custom_reference_id`. Remember the id for this user.

## Local files

Local files (paths on this computer, also inside `extra`) are uploaded to
OkVevo before the estimate. First ask the user to confirm they have the right to use them
(faces, voices, footage); then pass `rights_confirmed: true`. Video clips for
workflows must be local files or earlier OkVevo uploads, not web links.

## Rules

- Never name the companies behind the models. Use the model names from
  `media_models`.
- Never say generation is unavailable without calling the tool first.
- `model_choice_required` → ask the user to pick from `options`, then call again.
- `unknown_model` → use one of the `closest` ids or `media_models` `search`.
- Any other error → tell the user the error text as it is.
