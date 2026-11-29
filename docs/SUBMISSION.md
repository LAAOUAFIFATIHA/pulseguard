# PulseGuard — #BuildHybridAI 2026 submission

Text for the Devpost form. Copy each section into the matching field.

- **Platform:** Web (Chrome)
- **Live app:** https://pulseguard-792bd.web.app
- **Code:** https://github.com/LAAOUAFIFATIHA/pulseguard (Apache-2.0)
- **Demo video:** *(add the YouTube link here after uploading)*

## Elevator pitch (one line)

A smart running shirt and web app whose hybrid AI coach watches your heart in real time: Gemini Nano on the device when it can, Gemini in the cloud when it can't.

## Inspiration

Runners and amateur athletes miss warning signs: a racing heart at rest, an irregular rhythm, overheating on a hot run. Chest straps are uncomfortable and most people stop wearing them, and heart data is some of the most private data there is. We wanted a coach that is always there during the run, answers fast, works offline when it can, and does not send private health notes to a server unless the runner agrees.

## What it does

- **Live monitor.** A smart shirt (simulated in this version) streams ECG, heart rate, skin temperature, humidity and movement. Threshold rules check every beat on the device and raise alerts: fast or slow heart rate, irregular rhythm, heart rate above the zone, overheating, electrode off.
- **Automatic AI safety check.** When data starts or a new alert appears, the AI gives a verdict, OK, WATCH or DANGER, with one short instruction. Each answer has a badge that says whether it ran **on device** or **in the cloud**.
- **AI coach.** Short coaching tips during the run, read aloud. A doctor-ready summary of the session. Private symptom notes turned into structured tags. A request log shows the source and response time of every answer.
- **AI run planner.** The AI returns the plan as strict JSON: warm-up, run and walk segments, water stops and heart-rate zones. A validator checks safety rules (warm-up, cool-down, water frequency, heat). If the AI is unavailable or breaks a rule, a rules-based plan is used and labelled as such. A live mode then follows the plan with voice cues in English, French or Arabic.
- **Teams and safety.** Teammates share their live status, and an urgent alert warns the whole team, with location during a group run.
- **Community.** Feed of shared runs, friends and follows, an Elo-style rating with ranks, challenges between friends, leaderboards, badges and personal records.
- **Smart shirt shop.** Runners design their shirt in 3D: colours, neck, sleeves, fit, size, sensor pack and a printed name. An **On-shirt AI** option adds a neural processor to the shirt, so the analysis can stay on the garment. Orders are saved in Firestore, and the security rules recompute the price. The team receives orders in an Excel file.
- **Privacy.** Only 10-second summaries are stored, never raw ECG. Runners can export or delete all their data.

**Value proposition:** a safety coach that is always on and answers fast, for runners who will not wear a chest strap. Private by default: the private notes stay on the device, and everything else goes to the cloud only when the device cannot do it.

## How we built it — Firebase AI Logic hybrid inference

All AI calls go through the **Firebase AI Logic Web SDK** (`firebase/ai`, see `src/ai.js`). Each job has its own model object and routing mode, chosen for that job:

| Job | Mode | Why |
|---|---|---|
| Live coaching tips, automatic safety check | `InferenceMode.PREFER_ON_DEVICE` | Short and frequent prompts: fast, free and private on Gemini Nano; cloud fallback when Nano is missing |
| Doctor report and trends | `InferenceMode.PREFER_IN_CLOUD` | Long context and long output; falls back to the device if the cloud call fails |
| Private symptom notes | `InferenceMode.ONLY_ON_DEVICE` first | Health notes never leave the device; the cloud is used only after the user agrees (`ONLY_IN_CLOUD` model) |
| Run plan | Hybrid with structured output | `responseSchema` in the cloud and `responseConstraint` (JSON schema) on device, so both return the same JSON |

- Answers stream, and the app reads `InferenceSource` to show the **On device / In cloud** badge and to log the response time.
- The app checks `LanguageModel.availability()` and can start the Gemini Nano download from a user click.
- **App Check** uses Google Cloud Fraud Defense (reCAPTCHA Enterprise) in production, and debug tokens in development.
- Other Firebase products: **Authentication** (email and Google, verified email required), **Cloud Firestore** (security rules covered by 50+ emulator tests), **Hosting**.
- Front end: Vite and plain JavaScript. Three.js for the 3D shirt. DiceBear (CC0) for avatars. ExcelJS and Firebase Admin for the team's order export.

## Challenges we ran into

- Making both paths return the **same structured output**: the cloud and on-device models take the JSON schema in different places.
- Choosing a routing mode per job instead of one mode for the whole app. Each choice is a trade-off between speed, privacy and answer length.
- An AI should never be the only safety layer. Rules raise the alert first, and the AI explains it. AI run plans are validated, with a rules fallback.
- Writing Firestore rules that keep health data private while friends, teams and leaderboards still work.

## Accomplishments that we're proud of

- A complete product, not only a demo: monitoring, coaching, planning, teams, community and a shop.
- Every AI answer is transparent: where it ran and how long it took.
- Privacy by design: no raw ECG stored, private notes on device only, data export and account deletion.

## What we learned

The hybrid SDK makes "on device first, cloud when needed" a per-call decision, so routing is part of product design, not only an infrastructure choice.

## What's next

- Build the physical shirt (ESP32-S3, AD8232 ECG front-end, textile electrodes) and stream it over Bluetooth.
- Bring the on-shirt AI module to life, and add an Android version with Gemini Nano.
- Validate the measurements against a reference chest strap with local running clubs.

## Built during the submission period

PulseGuard is a **new project**: the whole repository was created during the contest (first commit on Nov 26, 2026). The git history shows every step: hybrid inference with App Check, live ECG simulator and anomaly rules, AI coach, history and replay, teams and alerts, community and rating, AI run planner, 3D shirt shop, and the orders export.

**Disclosure:** we used open-source libraries (Firebase JS SDK, Vite, Three.js, DiceBear, ExcelJS) under their licences, and AI coding assistants during development. The smart shirt hardware is **simulated** in this version: the sensor data comes from a built-in simulator, and the 3D hardware layout is in `hardware/`. PulseGuard is a training aid, **not a medical device**.

## Testing instructions

1. Open https://pulseguard-792bd.web.app in **Chrome** on a computer.
2. Create an account with any email address, confirm it from the verification email, then fill in the short profile. *(Or use the judge account given in the private testing field.)*
3. **Live monitor:** choose a scenario (for example *Running in heat*), set *Demo ×10*, then press **Start**. Alerts appear within seconds, and the **AI safety check** shows a verdict with an *On device* or *In cloud* badge.
4. **AI coach:** press *Coaching tip* or *Doctor report*, and open the request log to see the source and response time. On a Chrome with Gemini Nano available, the coaching tip runs *On device*. Otherwise it falls back to the cloud. The pill at the top shows the Gemini Nano status, and *Prepare on-device model* starts the download.
5. **Plan a run → Make my plan**, then *Start in live mode*.
6. **Smart shirt:** change colours, neck and sleeves, switch on *On-shirt AI*, and send a test order (no payment).

Local run with demo data: see the README (`npm install`, `npm run emulators`, `npm run seed:demo`, `npx vite --mode emulator --port 5180`).
