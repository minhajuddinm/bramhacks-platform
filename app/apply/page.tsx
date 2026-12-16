'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CircleAlert, MoveDown, MoveUp, X } from 'lucide-react';
import { PublicShell } from '@/components/PublicShell';
import { Field, Patch, usePageTitle } from '@/components/ui';
import { MailPreview } from '@/components/MailPreview';
import { EVENT, LEVELS, MISSIONS, SHIRTS, SKILLS, missionById } from '@/lib/data';
import { render } from '@/lib/templates';
import { fmtDate } from '@/lib/format';
import { useStore } from '@/lib/store';
import * as E from '@/lib/engine';
import type { Level, Person } from '@/lib/types';

type Form = {
  first: string; last: string; pronouns: string; email: string; phone: string; city: string;
  age18: '' | 'yes' | 'no'; guardianName: string;
  level: string; school: string; firstHackathon: '' | 'yes' | 'no'; skills: string[];
  missions: string[]; answer: string;
  dietary: string; access: string; shirt: string;
  privacy: boolean; conduct: boolean; smsConsent: boolean; photoConsent: boolean;
};
const BLANK: Form = {
  first: '', last: '', pronouns: '', email: '', phone: '', city: 'Brampton', age18: '', guardianName: '',
  level: '', school: '', firstHackathon: '', skills: [], missions: [], answer: '',
  dietary: '', access: '', shirt: 'M', privacy: false, conduct: false, smsConsent: false, photoConsent: false,
};

const STEPS = ['About you', 'Background', 'Missions', 'At the event', 'Consent'];
type Errors = Partial<Record<keyof Form, string>>;

function validate(step: number, f: Form): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!f.first.trim()) e.first = 'Enter your first name.';
    if (!f.last.trim()) e.last = 'Enter your last name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter an email address like name@example.com.';
    if (f.phone && f.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number, or leave it blank.';
    if (!f.city.trim()) e.city = 'Enter the city you live in.';
    if (!f.age18) e.age18 = 'Tell us if you will be 18 or older on March 12, 2027.';
    if (f.age18 === 'no' && !f.guardianName.trim()) e.guardianName = 'Enter the name of a parent or guardian.';
  }
  if (step === 1) {
    if (!f.level) e.level = 'Choose what you do now.';
    if (!f.school.trim()) e.school = 'Enter your school or workplace.';
    if (!f.firstHackathon) e.firstHackathon = 'Tell us if this is your first hackathon.';
    if (!f.skills.length) e.skills = 'Pick at least one skill. Pick "Product" or "Pitching" if you do not code.';
  }
  if (step === 2) {
    if (!f.missions.length) e.missions = 'Pick at least one mission.';
    if (f.answer.trim().length < 20) e.answer = 'Write at least one sentence (20 characters or more).';
  }
  if (step === 4) {
    if (!f.privacy) e.privacy = 'You need to read the privacy notice to apply.';
    if (!f.conduct) e.conduct = 'You need to agree to the code of conduct to apply.';
  }
  return e;
}

export default function Apply() {
  usePageTitle('Apply');
  const { state, act, signIn } = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(BLANK);
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<Person | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const closed = state.now >= state.settings.appsClose;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  useEffect(() => { headRef.current?.focus(); }, [step, done]);

  const next = () => {
    const e = validate(step, f);
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    if (step < STEPS.length - 1) setStep(step + 1);
    else submit();
  };

  const submit = () => {
    let id = '';
    const err = act((s) => {
      const r = E.apply(s, {
        first: f.first.trim(), last: f.last.trim(), pronouns: f.pronouns.trim(), email: f.email.trim(), phone: f.phone.trim(),
        smsConsent: f.smsConsent && !!f.phone.trim(), photoConsent: f.photoConsent, age18: f.age18 === 'yes',
        guardianName: f.age18 === 'no' ? f.guardianName.trim() : undefined, level: f.level as Level, school: f.school.trim(),
        city: f.city.trim(), skills: f.skills, missions: f.missions, firstHackathon: f.firstHackathon === 'yes',
        answer: f.answer.trim(), dietary: f.dietary.trim(), access: f.access.trim(), shirt: f.shirt,
      });
      id = r.id;
      return r;
    });
    if (err) {
      if (/email/.test(err)) { setStep(0); setErrors({ email: err }); }
      return;
    }
    setDone({ ...(BLANK as unknown as Person), id, first: f.first.trim(), last: f.last.trim(), email: f.email.trim().toLowerCase(), phone: f.phone } as Person);
  };

  const toggleSkill = (s: string) => set('skills', f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s]);
  const toggleMission = (m: string) => set('missions', f.missions.includes(m) ? f.missions.filter((x) => x !== m) : f.missions.length >= 3 ? f.missions : [...f.missions, m]);
  const move = (i: number, d: -1 | 1) => {
    const a = [...f.missions];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    set('missions', a);
  };

  const errList = Object.entries(errors).filter(([, v]) => v) as [keyof Form, string][];

  if (done) {
    const person = state.people.find((p) => p.id === done.id) ?? done;
    const mail = render('received', person, state);
    return (
      <PublicShell>
        <section className="band">
          <div className="wrap layout-2" style={{ alignItems: 'start' }}>
            <div className="stack-l">
              <div className="stack">
                <span className="tag tag-go">Application received</span>
                <h1 ref={headRef} tabIndex={-1}>Thanks, {person.first}. You are in the queue.</h1>
                <p className="muted" style={{ fontSize: 18, maxWidth: '54ch' }}>
                  We send invitations in waves after applications close on {fmtDate(state.settings.appsClose)}. You will get an email the day your wave goes out. Your application number is <b className="mono">{person.code}</b>.
                </p>
              </div>
              <ol className="pipeline" aria-label="Your progress">
                <li data-s="done"><strong>Applied</strong><span>Today</span></li>
                <li data-s="now"><strong>Review</strong><span>Until waves go out</span></li>
                <li><strong>Invitation</strong><span>By email</span></li>
                <li><strong>RSVP</strong><span>Within 72 hours</span></li>
                <li><strong>Event</strong><span>Mar 12</span></li>
              </ol>
              <div className="row">
                <button type="button" className="btn btn-primary" onClick={() => { signIn('participant', person.id); router.push('/me'); }}>
                  Open my portal <ArrowRight aria-hidden="true" />
                </button>
                <Link href="/handbook" className="btn btn-ghost">Read the handbook</Link>
              </div>
            </div>
            <div className="stack-s">
              <h2 style={{ fontSize: 18 }}>The email we would send</h2>
              <p className="small muted">Preview only. This demo sends no real email or text.</p>
              <MailPreview channel="email" to={person.email} subject={mail.subject} body={mail.text} />
            </div>
          </div>
        </section>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <section className="band" style={{ paddingTop: 40 }}>
        <div className="wrap" style={{ maxWidth: 860 }}>
          <p className="faint small" style={{ marginBottom: 8 }}>{EVENT.name} application</p>
          <h1 ref={headRef} tabIndex={-1} style={{ marginBottom: 8 }}>{STEPS[step]}</h1>
          <p className="muted" style={{ marginBottom: 28 }}>Step {step + 1} of {STEPS.length}. About ten minutes in total. Fields marked optional can stay blank.</p>

          {closed && (
            <div className="note note-warn" style={{ marginBottom: 24 }}>
              <CircleAlert aria-hidden="true" />
              <span>Applications closed on {fmtDate(state.settings.appsClose)} in this demo phase. You can still try the form; switch the demo phase to "Applications open" to see the normal flow.</span>
            </div>
          )}

          <ol className="steps" aria-label="Application steps">
            {STEPS.map((s, i) => (
              <li key={s} data-state={i < step ? 'done' : i === step ? 'now' : 'todo'} aria-current={i === step ? 'step' : undefined}>
                <span>{s}</span>
                {i < step && <span className="sr"> (done)</span>}
              </li>
            ))}
          </ol>

          {errList.length > 0 && (
            <div ref={summaryRef} tabIndex={-1} className="note note-stop" role="alert" style={{ marginBottom: 24 }}>
              <CircleAlert aria-hidden="true" />
              <div>
                <strong>Fix {errList.length === 1 ? 'this' : `these ${errList.length}`} before you continue</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  {errList.map(([k, v]) => <li key={k}><a href={`#f-${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(`f-${k}`)?.focus(); }}>{v}</a></li>)}
                </ul>
              </div>
            </div>
          )}

          <form noValidate onSubmit={(e) => { e.preventDefault(); next(); }} className="stack-l">
            {step === 0 && (
              <>
                <div className="grid-2">
                  <Field id="f-first" label="First name" error={errors.first}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" autoComplete="given-name" value={f.first} onChange={(e) => set('first', e.target.value)} />}</Field>
                  <Field id="f-last" label="Last name" error={errors.last}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" autoComplete="family-name" value={f.last} onChange={(e) => set('last', e.target.value)} />}</Field>
                </div>
                <div className="grid-2">
                  <Field id="f-email" label="Email" hint="We send your invitation and pass here." error={errors.email}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" type="email" autoComplete="email" inputMode="email" value={f.email} onChange={(e) => set('email', e.target.value)} />}</Field>
                  <Field id="f-phone" label="Mobile phone" optional hint="For event-day texts, only if you agree to them on the last step." error={errors.phone}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" type="tel" autoComplete="tel" inputMode="tel" placeholder="905 555 0123" value={f.phone} onChange={(e) => set('phone', e.target.value)} />}</Field>
                </div>
                <div className="grid-2">
                  <Field id="f-pronouns" label="Pronouns" optional hint="Shown on your badge and team page.">{(a) => <input id={a.id} aria-describedby={a.describedBy} className="input" value={f.pronouns} onChange={(e) => set('pronouns', e.target.value)} />}</Field>
                  <Field id="f-city" label="City you live in" error={errors.city}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" autoComplete="address-level2" value={f.city} onChange={(e) => set('city', e.target.value)} />}</Field>
                </div>
                <fieldset aria-describedby={errors.age18 ? 'e-age' : undefined}>
                  <legend id="f-age18" tabIndex={-1}>Will you be 18 or older on March 12, 2027?</legend>
                  <div className="grid-2">
                    {(['yes', 'no'] as const).map((v) => (
                      <label key={v} className="check">
                        <input type="radio" name="age18" checked={f.age18 === v} onChange={() => set('age18', v)} />
                        <span><strong>{v === 'yes' ? 'Yes, 18 or older' : 'No, 14 to 17'}</strong>{v === 'no' && <span>A parent or guardian signs a consent form at check-in.</span>}</span>
                      </label>
                    ))}
                  </div>
                  {errors.age18 && <p className="err" id="e-age" style={{ marginTop: 6 }}>{errors.age18}</p>}
                </fieldset>
                {f.age18 === 'no' && (
                  <Field id="f-guardianName" label="Parent or guardian name" error={errors.guardianName}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" value={f.guardianName} onChange={(e) => set('guardianName', e.target.value)} />}</Field>
                )}
              </>
            )}

            {step === 1 && (
              <>
                <div className="grid-2">
                  <Field id="f-level" label="What do you do now?" error={errors.level}>{(a) => (
                    <select id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="select" value={f.level} onChange={(e) => set('level', e.target.value)}>
                      <option value="">Choose one</option>
                      {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                    </select>
                  )}</Field>
                  <Field id="f-school" label="School or workplace" error={errors.school}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" autoComplete="organization" value={f.school} onChange={(e) => set('school', e.target.value)} />}</Field>
                </div>
                <fieldset>
                  <legend id="f-firstHackathon" tabIndex={-1}>Is this your first hackathon?</legend>
                  <div className="grid-2">
                    {(['yes', 'no'] as const).map((v) => (
                      <label key={v} className="check">
                        <input type="radio" name="first" checked={f.firstHackathon === v} onChange={() => set('firstHackathon', v)} />
                        <span><strong>{v === 'yes' ? 'Yes, my first one' : 'No, I have been to one before'}</strong>{v === 'yes' && <span>We hold places for first-time hackers.</span>}</span>
                      </label>
                    ))}
                  </div>
                  {errors.firstHackathon && <p className="err" style={{ marginTop: 6 }}>{errors.firstHackathon}</p>}
                </fieldset>
                <fieldset>
                  <legend id="f-skills" tabIndex={-1}>Skills survey: what can you bring to a team?</legend>
                  <p className="hint" style={{ marginBottom: 10 }}>Pick all that apply. We use these to suggest teammates. {f.skills.length > 0 && <b>{f.skills.length} picked.</b>}</p>
                  <div className="chips">
                    {SKILLS.map((s) => (
                      <button key={s} type="button" className="chip" aria-pressed={f.skills.includes(s)} onClick={() => toggleSkill(s)}>
                        {f.skills.includes(s) && <Check aria-hidden="true" />}{s}
                      </button>
                    ))}
                  </div>
                  {errors.skills && <p className="err" style={{ marginTop: 8 }}>{errors.skills}</p>}
                </fieldset>
              </>
            )}

            {step === 2 && (
              <>
                <fieldset>
                  <legend id="f-missions" tabIndex={-1}>Pick up to three missions, then put them in order</legend>
                  <p className="hint" style={{ marginBottom: 12 }}>Your first choice counts most for team matching. You can change your mind with your team later.</p>
                  <div className="choice-grid">
                    {MISSIONS.map((m) => {
                      const r = f.missions.indexOf(m.id);
                      return (
                        <button key={m.id} type="button" className="choice" aria-pressed={r >= 0} onClick={() => toggleMission(m.id)} aria-describedby={`mb-${m.id}`}>
                          <Patch mission={m.id} small />
                          <span><strong>{m.name}</strong><span id={`mb-${m.id}`}>{m.blurb}</span></span>
                          <span className="rank" aria-hidden="true">{r >= 0 ? r + 1 : ''}</span>
                          {r >= 0 && <span className="sr">, choice {r + 1}</span>}
                        </button>
                      );
                    })}
                  </div>
                  {errors.missions && <p className="err" style={{ marginTop: 8 }}>{errors.missions}</p>}
                </fieldset>
                {f.missions.length > 1 && (
                  <div className="card card-tight stack-s">
                    <h2 style={{ fontSize: 16 }}>Your order</h2>
                    <ol className="list">
                      {f.missions.map((id, i) => (
                        <li key={id} className="row-between" style={{ padding: '8px 0' }}>
                          <span className="row" style={{ gap: 10 }}><b className="num">{i + 1}.</b> {missionById(id).name}</span>
                          <span className="row" style={{ gap: 4 }}>
                            <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${missionById(id).name} up`}><MoveUp aria-hidden="true" /></button>
                            <button type="button" className="icon-btn" disabled={i === f.missions.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${missionById(id).name} down`}><MoveDown aria-hidden="true" /></button>
                            <button type="button" className="icon-btn" onClick={() => toggleMission(id)} aria-label={`Remove ${missionById(id).name}`}><X aria-hidden="true" /></button>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
                <Field id="f-answer" label="What would you build for Brampton?" hint="Two or three sentences. Plain ideas are welcome; we read every answer." error={errors.answer}>{(a) => (
                  <textarea id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="textarea" maxLength={600} value={f.answer} onChange={(e) => set('answer', e.target.value)} />
                )}</Field>
                <p className="tiny faint" style={{ marginTop: -18 }} aria-live="polite">{f.answer.length} of 600 characters</p>
              </>
            )}

            {step === 3 && (
              <>
                <Field id="f-dietary" label="Dietary needs" optional hint="Allergies, religious diets or anything catering should plan for.">{(a) => <input id={a.id} aria-describedby={a.describedBy} className="input" value={f.dietary} onChange={(e) => set('dietary', e.target.value)} />}</Field>
                <Field id="f-access" label="Accessibility needs" optional hint="Only organizers see this. Tell us anything that helps you take part, such as seating, quiet space, captions or mobility access.">{(a) => <textarea id={a.id} aria-describedby={a.describedBy} className="textarea" value={f.access} onChange={(e) => set('access', e.target.value)} />}</Field>
                <Field id="f-shirt" label="T-shirt size">{(a) => (
                  <select id={a.id} aria-describedby={a.describedBy} className="select" value={f.shirt} onChange={(e) => set('shirt', e.target.value)} style={{ maxWidth: 200 }}>
                    {SHIRTS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                )}</Field>
              </>
            )}

            {step === 4 && (
              <>
                <div className="card stack-s" id="privacy-notice">
                  <h2 style={{ fontSize: 18 }}>Privacy notice</h2>
                  <p className="small muted">The City of Brampton collects this information under the Municipal Freedom of Information and Protection of Privacy Act (MFIPPA) to run BramHacks 2027: to review applications, contact you, form teams, check you in and judge projects. Data is stored in Canada. The City keeps an export after the event; all other copies are deleted by April 30, 2027. Questions go to {EVENT.contact}.</p>
                </div>
                <div className="stack-s">
                  <label className="check">
                    <input id="f-privacy" type="checkbox" checked={f.privacy} onChange={(e) => set('privacy', e.target.checked)} aria-invalid={!!errors.privacy} />
                    <span><strong>I have read the privacy notice</strong><span>Required.</span></span>
                  </label>
                  {errors.privacy && <p className="err">{errors.privacy}</p>}
                  <label className="check">
                    <input id="f-conduct" type="checkbox" checked={f.conduct} onChange={(e) => set('conduct', e.target.checked)} aria-invalid={!!errors.conduct} />
                    <span><strong>I agree to follow the <Link href="/handbook#conduct" target="_blank">code of conduct</Link></strong><span>Required. Opens in a new tab.</span></span>
                  </label>
                  {errors.conduct && <p className="err">{errors.conduct}</p>}
                  <label className="check">
                    <input type="checkbox" checked={f.smsConsent} disabled={!f.phone.trim()} onChange={(e) => set('smsConsent', e.target.checked)} />
                    <span><strong>Text me about my application and event-day updates</strong><span>{f.phone.trim() ? 'Optional. Reply STOP to any text to opt out.' : 'Add a mobile number on step 1 to turn this on.'}</span></span>
                  </label>
                  <label className="check">
                    <input type="checkbox" checked={f.photoConsent} onChange={(e) => set('photoConsent', e.target.checked)} />
                    <span><strong>The City may use photos of me from the event</strong><span>Optional. Your badge shows a marker if you say no, so photographers skip you.</span></span>
                  </label>
                </div>
                <div className="card card-tight">
                  <h2 style={{ fontSize: 16, marginBottom: 8 }}>Check your answers</h2>
                  <dl className="grid-2 small" style={{ margin: 0 }}>
                    <div><dt className="faint">Name</dt><dd style={{ margin: 0 }}>{f.first} {f.last}</dd></div>
                    <div><dt className="faint">Email</dt><dd style={{ margin: 0 }}>{f.email}</dd></div>
                    <div><dt className="faint">Skills</dt><dd style={{ margin: 0 }}>{f.skills.join(', ')}</dd></div>
                    <div><dt className="faint">Missions</dt><dd style={{ margin: 0 }}>{f.missions.map((m, i) => `${i + 1}. ${missionById(m).short}`).join('  ')}</dd></div>
                  </dl>
                </div>
              </>
            )}

            <div className="row-between" style={{ borderTop: '1px solid var(--line)', paddingTop: 20 }}>
              {step > 0 ? (
                <button type="button" className="btn btn-ghost" onClick={() => { setErrors({}); setStep(step - 1); }}><ArrowLeft aria-hidden="true" /> Back</button>
              ) : <span />}
              <button type="submit" className="btn btn-primary">
                {step === STEPS.length - 1 ? 'Submit application' : 'Continue'} <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </section>
    </PublicShell>
  );
}

