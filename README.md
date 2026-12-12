# ترياق — دليلك الموثوق للدواء

Static site (index.html + app.js + data.js) + Supabase edge function `tiryaq` (supabase/tiryaq/index.ts, verify_jwt off).

- Names → ingredients: RxNorm (rxnav.nlm.nih.gov), Arabic brand/generic dictionary in data.js.
- Labels: openFDA drug/label (generic_name.exact + route; best label by patient sections, original packager, strength `s=`).
- AI (edge fn): explain / ask / interact / read_box. Every Arabic statement carries a verbatim label quote; the function drops any statement whose quote is not in the label. Explanations cached per set_id+version.
- Cabinet interactions are deterministic first (duplicate ingredient, same FDA class, label text search with quotes), AI only explains the evidence.
- Needs secret GEMINI_API_KEY (or OPENAI_API_KEY / ANTHROPIC_API_KEY) in Supabase → Edge Functions → Secrets. Optional OPENFDA_KEY.
- Read-aloud: secret ELEVENLABS_API_KEY (voice Ashraf, eleven_v4); audio streamed once per drug and stored in the public bucket `tiryaq-tts`.
