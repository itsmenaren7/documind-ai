# DocuMind AI — 30-Second Launch Video Production Notes & Storyboard

## 1. Technical Specifications
- **Composition ID**: `DocuMindLaunch` (`video/src/DocuMindLaunch.tsx`)
- **Resolution & Aspect Ratio**: `1920 × 1080` (`16:9` Full HD)
- **Frame Rate & Length**: `30 FPS` · `900 frames` (**exactly `30.00 seconds`**)
- **Codec**: H.264 MP4 (`yuv420p`) + AAC 48 kHz Stereo (`192k`)
- **Language**: English narration (`en-US-AndrewNeural`) and English kinetic typography

---

## 2. Scene-by-Scene Storyboard & Cue Sheet

| Scene | Time | Frames | Visual Direction & Motion Graphics | On-Screen English Text | Audio & Voiceover Sync |
|---|---|---|---|---|---|
| **1. The Problem** | `0.00s–4.00s` | `0–120` | 3D-perspective fly-through across floating Glassmorphism `PDF`/`DOCX`/`XLSX` shards with radial midnight lighting & floating particles | *"Information is everywhere."* -> *"Intelligence is what matters."* | `0.25s–3.83s` VO + deep sub impact at `0.02s`, shimmer at `2.10s` |
| **2. Brand Intro** | `4.00s–8.00s` | `120–240` | Dual cyan/violet light streaks cross screen; orbital rings converge into illuminated `GlassLogo` reveal | *"INTRODUCING DOCUMIND AI"* · *"Enterprise Document Intelligence Platform"* | `4.15s–7.78s` VO + cinematic impact at `4.00s`, 120 BPM pulse enters |
| **3. Document Intelligence** | `8.00s–13.00s` | `240–390` | 5-stage illuminated glass pipeline beam (`1.0s` active highlight per stage) with animated vector bars | Stages: *Document Ingestion*, *Text Extraction*, *Intelligent Chunking*, *Embedding Generation*, *Vector Search* | `8.15s–12.78s` VO + rhythmic stage chimes (`8.2s`–`12.2s`) |
| **4. AI Intelligence** | `13.00s–18.00s` | `390–540` | Neural retrieval topology SVG with luminous synaptic packets + live prompt card lighting `[P1]` / `[P2]` citation pills | *"From documents to actionable intelligence."* | `13.15s–17.30s` VO + harmonic chime at `13.10s` |
| **5. Real App Showcase** | `18.00s–23.00s` | `540–690` | 3D-angled translucent glass viewport sweeping across 5 real `1920×1080` captured screens with Ken Burns motion | *Main Dashboard*, *Interactive Analytics*, *Document Library*, *AI Assistant*, *Project Intelligence* | `18.15s–22.78s` VO + transition sweeps synchronized at each cut |
| **6. Security Intelligence** | `23.00s–27.00s` | `690–810` | Actual Security Center radar/doughnut/table screens (`100%` score, `9/10` probes, `0` failed) + holographic scan beam & radar HUD | *"SECURITY INTELLIGENCE CENTER"* · *"Zero-Trust Verification & Risk Analytics"* | `23.15s–26.80s` VO + cyber impact at `23.00s` & chime at `25.00s` |
| **7. Final Brand Reveal** | `27.00s–30.00s` | `810–900` | Radiant convergence onto `GlassLogo` + tagline, fading smoothly to deep midnight black at frame `900` | *"DOCUMIND AI"* · *"INTELLIGENCE BEYOND DOCUMENTS."* | `27.05s–29.78s` VO + final chord resolve decaying cleanly to `30.00s` |

---

## 3. Deliverables & Project Structure
- **Final 30s MP4**: `video/out/documind-launch-30s.mp4`
- **Thumbnail Still**: `video/out/thumbnail.png` (captured at frame `195` — Scene 2 Brand Reveal)
- **Remotion Source Project**: `video/src/DocuMindLaunch.tsx`, `video/src/Root.tsx`, `video/src/theme.ts`, `video/src/components/`
- **Individual Reusable Scene Compositions**: `Scene1Problem`, `Scene2Intro`, `Scene3Pipeline`, `Scene4NeuralAI`, `Scene5AppShowcase`, `Scene6Security`, `Scene7Finale` (`video/src/scenes/`)
- **Audio Assets (`video/public/assets/audio/`)**: `master_mix.wav`, `voiceover_track.wav`, `music_bed.wav`, `sfx_track.wav`, `segments/scene1..scene7.*`
- **Real App Screenshots (`video/public/assets/screens/`)**: `dashboard-hero.png`, `dashboard-charts.png`, `documents-library.png`, `ai-assistant.png`, `project-analytics.png`, `security-center.png`, `security-table.png`
