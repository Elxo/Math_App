# Survey questions (create these in Tally.so or Google Forms)

Paste the form's **embed URL** into `surveyUrl` in `src/config.ts`.
The site embeds it in an iframe on `/aptauja/` and also shows a plain link as a fallback.
Local progress data is never sent to the form.

1. **Es esmu:** skolēns / vecāks / skolotājs / cits *(viena izvēle)*
2. **Kuru tēmu izmēģināji?** Trigonometrija / Pakāpes, saknes un logaritmi / Varbūtība un kombinatorika *(vairākas izvēles)*
3. **Kurš skaidrojuma veids palīdzēja vislabāk?** Vizuāli / Soli pa solim / Ar piemēru / Neviens *(viena izvēle)*
4. **Vai pēc šī saprati tēmu labāk nekā pēc stundas skolā?** skala 1–5 (1 — daudz sliktāk, 5 — daudz labāk)
5. **Kādas tēmas tev vajag nākamās?** *(brīvs teksts)*
6. **Cena mēnesī** — katrai summai (5 € / 10 € / 15 € / 20 € / 30 €) izvēlies vienu:
   „par lētu, lai uzticētos” / „izdevīga” / „dārga, bet apsvērtu” / „par dārgu” *(matricas jautājums)*
7. **E-pasts, ja vēlies agrīnu piekļuvi** *(nav obligāts)*
   - [ ] **Piekrītu, ka ar mani sazinās par platformas agrīno piekļuvi.** *(obligāta atzīme, ja e-pasts ir ievadīts)*

Form settings to check:
- Don't collect respondents' email addresses automatically (Google Forms: *Settings → Responses → Collect email addresses: Do not collect*).
- Add a short privacy line at the top of the form: who collects the answers, what for, and how to ask for deletion.
