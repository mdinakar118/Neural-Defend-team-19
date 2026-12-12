# Neural Defend — Coercion & Confirmation-Trap Call Guard (Round 2 MVP)

> **SIMULATED & ILLUSTRATIVE BUYER MODEL** — Built for Small Finance Banks (SFBs) & Consumer Lending / Loan Verification Calls. All scenarios, transcripts, reference IDs, and INR exposure figures are simulated for buyer ROI modeling and agent training. No real customer data, no real phone numbers, and no ML/audio deepfake detection or voice-cloning code are included.

---

## What This MVP Does

**"Don't rebuild detection: build what makes the buyer say yes."**

This single-page web application packages Neural Defend's detection proof into three buyer- and operations-ready tools using 100% pure HTML5, CSS3, and vanilla JavaScript (zero build tools, zero external servers):

1. **Tab 1 — Buyer Loss Calculator (ROI & Exposure):** Interactive INR (`₹`) exposure and savings model for Heads of Fraud Risk, Operations, and CISOs, showing Monthly At-Risk Call Incidents, Monthly Unprotected Exposure, Estimated Monthly Loss Prevented, and Annualized Savings.
2. **Tab 2 — Fake-Call Simulator (Agent Training Drill):** Four simulated lending/verification call scenarios loaded from `scenarios.json` (`SIM-01` through `SIM-04`) with instant Pass/Fail feedback, protocol checklists, and a live `Correct / Attempted` Training Score.
3. **Tab 3 — Live Signal Inside Their System (Agent Console & Audit Log):** Simulated lending agent workspace where users load preset cases or enter custom call notes, toggle 4 coercion risk flags, run a deterministic 0–100 Risk Score check, view Green/Amber/Red mid-call alerts, and record every check in a Session Verification Audit Log.

---

## How the 3-Step Risk & Buyer Workflow Works

1. **Step 1 — Signal & Context Capture:** Captures call/scenario inputs (urgency pressure, upfront fee request, account/payout change, unverified "quick confirmation" push, or custom call notes) alongside Neural Defend's public detection proof (Podonos Independent Benchmark: **#1 of 28 systems at 99.93%** on audio deepfake detection; Pindrop 2025 Report: **1,300%** rise in deepfake fraud attempts in 2024, **46 sec** fraud attempt frequency in a US contact centre, **149%–475%** growth in synthetic voice attacks in banking & insurance).
2. **Step 2 — Deterministic Risk & Coercion Scoring:** Evaluates active risk flags (up to 80 pts) and high-pressure keyword cues (up to 25 pts) to compute a transparent **0–100 Risk Score**, status (`LOW RISK` 0–29, `SUSPICIOUS` 30–59, `HIGH CLONE / SCAM RISK` 60–100), and exact triggered reasons.
3. **Step 3 — Buyer ROI & Agent Action Enforcement:** Translates risk exposure into INR (`₹`) for the buyer and enforces an explicit next action (**Approve**, **Step-Up Verification** via official callback / Video KYC, or **Block & Escalate**) logged in a session audit trail.

---

## Run Locally

Because `app.js` fetches `scenarios.json`, serve the folder over a local static HTTP server (Python, Node, or VS Code Live Server):

```bash
# Using Python 3 (built into macOS/Linux)
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080) in your browser.

---

## Publish a Live Link via GitHub Pages

1. Push the repository to GitHub (`main` branch).
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, select **Source: Deploy from a branch**.
4. Choose Branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait ~1–2 minutes for GitHub Pages to build; your live URL (`https://<org-or-user>.github.io/<repo-name>/`) will appear at the top of the Pages settings screen.

---

## 6-Teammate Clean Commit Split (Before Round 2 Submission Lock)

To avoid merge conflicts and keep every teammate's contribution cleanly attributable in Git history:

| Teammate | Owned File / Folder | Scope of Commits |
| :--- | :--- | :--- |
| **Teammate 1** | `index.html` | Header benchmarks, 3-Step How It Works explainer, semantic tab & console markup |
| **Teammate 2** | `styles.css` | Responsive layout, enterprise color tokens, Green/Amber/Red alert banners, mobile breakpoints |
| **Teammate 3** | `app.js` (Calculator + Tabs) | Tab switching, INR `en-IN` formatter, ROI slider/number sync, breakdown table |
| **Teammate 4** | `app.js` (Simulator + Signal Engine) | Deterministic 0–100 scoring engine, keyword cue rules, simulator feedback, audit log |
| **Teammate 5** | `scenarios.json` | 4 simulated SFB/lending scenarios (`SIM-01` to `SIM-04`), transcripts, & checklists |
| **Teammate 6** | `README.md` & `/docs` | Documentation, GitHub Pages deployment guide, Round 2 pitch/demo notes in `/docs` |

**Recommended commit workflow:**
```bash
git pull origin main
git add <your-owned-file>
git commit -m "feat(<scope>): <short description>"
git push origin main
```
