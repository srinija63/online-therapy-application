import React, { useEffect, useRef, useState } from 'react';
import { homeAPI } from '../services/api';

const Home = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    homeAPI.getItems()
      .then(({ data }) => {
        if (!isMounted) return;
        setItems(data.items || []);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.response?.data?.error || 'Failed to load content');
      })
      .finally(() => {
        if (!isMounted) return;
        setLoading(false);
      });
    return () => { isMounted = false; };
  }, []);

  return (
    <div className="space-y-10">
      {error && (
        <div className="bg-red-50 text-red-800 border border-red-200 rounded p-3">{error}</div>
      )}

      <section className="rounded-xl p-6 md:p-8 bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 text-white">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl font-extrabold">Welcome to Your Mental Health Companion</h1>
            <p className="mt-3 text-indigo-50 max-w-2xl">
              Your well-being matters. Reflect, track your mood, and get supportive guidance.
              Small steps add up—consistency beats perfection.
            </p>
          </div>
          <div className="w-full md:w-56">
            <img
              src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=600&auto=format&fit=crop"
              alt="Calm illustration"
              className="w-full h-40 md:h-44 object-cover rounded-lg shadow-lg ring-1 ring-white/30"
            />
          </div>
        </div>
      </section>

      {/* Dynamic items from API, fallback to static if none */}
      {loading ? (
        <div className="text-center text-gray-500">Loading content…</div>
      ) : items.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((it) => (
            <article key={it.slug} className="card overflow-hidden">
              {it.image_url && (
                <img src={it.image_url} alt="section" className="w-full h-32 object-cover" />
              )}
              <h3 className="text-lg font-semibold text-gray-900">{it.title}</h3>
              {it.summary && <p className="mt-2 text-gray-600">{it.summary}</p>}
              {it.content && (
                <p className="mt-2 text-gray-600 whitespace-pre-line">{it.content}</p>
              )}
            </article>
          ))}
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-3 bg-yellow-50 border border-yellow-200 rounded p-4 text-yellow-800">
            <p className="font-medium">Getting started</p>
            <p className="mt-1">No home content found yet. Ask an admin to seed content or run the server command:</p>
            <code className="block mt-2 p-2 bg-yellow-100 rounded text-sm">npm run seed:home</code>
          </div>
          <div className="card overflow-hidden">
            <img src="https://images.unsplash.com/photo-1516822003754-cca485356ecb?q=80&w=600&auto=format&fit=crop" alt="Journal" className="w-full h-32 object-cover" />
            <h3 className="text-lg font-semibold text-gray-900">Journaling</h3>
            <p className="mt-2 text-gray-600">
              Writing about your thoughts and feelings can lower stress and improve clarity. Try adding a short entry
              each day to build a helpful habit.
            </p>
          </div>
          <div className="card overflow-hidden">
            <img src="https://images.unsplash.com/photo-1506126613408-eca07ce68773?q=80&w=600&auto=format&fit=crop" alt="Mood" className="w-full h-32 object-cover" />
            <h3 className="text-lg font-semibold text-gray-900">Mood Awareness</h3>
            <p className="mt-2 text-gray-600">
              Tracking mood over time can reveal patterns. Understanding triggers helps you make kinder, informed choices
              for yourself.
            </p>
          </div>
          <div className="card overflow-hidden">
            <img src="https://images.unsplash.com/photo-1517817748490-58e7b3b3e2b1?q=80&w=600&auto=format&fit=crop" alt="Support" className="w-full h-32 object-cover" />
            <h3 className="text-lg font-semibold text-gray-900">Compassionate Support</h3>
            <p className="mt-2 text-gray-600">
              The AI chat offers a non-judgmental space to reflect. It is not a replacement for professional care—reach
              out to local hotlines or clinicians if you need immediate help.
            </p>
          </div>
        </section>
      )}

      <section className="bg-blue-50 border border-blue-100 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-900">If you need urgent support</h3>
        <p className="mt-2 text-blue-800">
          If you are in crisis or thinking about harming yourself, seek immediate help:
        </p>
        <ul className="mt-3 list-disc list-inside text-blue-800 space-y-1">
          <li>United States: Call or text 988 (Suicide & Crisis Lifeline)</li>
          <li>United Kingdom & ROI: Samaritans 116 123</li>
          <li>Canada: Talk Suicide Canada 1-833-456-4566</li>
          <li>Australia: Lifeline 13 11 14</li>
          <li>
            India: Tele MANAS (Govt of India) — Free 24/7 support. Call <span className="font-semibold">14416</span>
          </li>
          <li>Or find local resources via your health services</li>
        </ul>
      </section>

      {/* 3x3 Emotion Matrix */}
      <section>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Emotion Matrix</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { name: 'Joy', emoji: '😊', info1: 'Warmth, energy, and a sense of ease.', info2: 'Notice what supports this feeling.', activity: 'Write 3 moments today that sparked even a small smile.' },
            { name: 'Gratitude', emoji: '🙏', info1: 'Appreciation for people or moments.', info2: 'Small acknowledgements build resilience.', activity: 'Send a short thank-you text to someone specific.' },
            { name: 'Calm', emoji: '🧘‍♀️', info1: 'Body feels settled and steady.', info2: 'Breath tends to be slower and deeper.', activity: 'Do 4-6 breathing for 2 minutes (inhale 4, exhale 6).' },
            { name: 'Sadness', emoji: '🌧️', info1: 'Sense of loss or heaviness.', info2: 'Gentle attention helps emotions move.', activity: 'Place a hand on your chest and name what you miss right now.' },
            { name: 'Anger', emoji: '🔥', info1: 'Energy rises with a need for boundaries.', info2: 'Channel it into clear, kind action.', activity: 'Practice a boundary phrase that feels right for you.' },
            { name: 'Anxiety', emoji: '💭', info1: 'Future-focused worry and restlessness.', info2: 'Ground with breath and nearby objects.', activity: 'Try the 5-4-3-2-1 grounding exercise around you.' },
            { name: 'Hope', emoji: '🌅', info1: 'Feeling possibility and direction.', info2: 'Name one small next step.', activity: 'Break a goal into a 5-minute task and schedule it.' },
            { name: 'Loneliness', emoji: '🤝', info1: 'Disconnection or longing for contact.', info2: 'Reach out to someone you trust.', activity: 'Plan a 10-minute call or walk with a friend.' },
            { name: 'Pride', emoji: '🏅', info1: 'Satisfaction in effort or growth.', info2: 'Acknowledge progress without comparison.', activity: 'List 3 efforts you made this week, no matter how small.' }
          ].map((e, idx) => {
            const palette = [
              { bg: 'bg-indigo-50', border: 'border-indigo-200' },
              { bg: 'bg-emerald-50', border: 'border-emerald-200' },
              { bg: 'bg-amber-50', border: 'border-amber-200' },
              { bg: 'bg-sky-50', border: 'border-sky-200' },
              { bg: 'bg-rose-50', border: 'border-rose-200' },
              { bg: 'bg-fuchsia-50', border: 'border-fuchsia-200' },
              { bg: 'bg-teal-50', border: 'border-teal-200' },
              { bg: 'bg-purple-50', border: 'border-purple-200' },
              { bg: 'bg-orange-50', border: 'border-orange-200' }
            ];
            const color = palette[idx % palette.length];
            return (
              <div key={e.name} className={`rounded-lg border p-4 ${color.bg} ${color.border}`}>
                <div className="flex items-center gap-2">
                  <span className="text-2xl" aria-hidden>{e.emoji}</span>
                  <h4 className="text-lg font-semibold text-gray-900">{e.name}</h4>
                </div>
                <p className="mt-2 text-gray-700">{e.info1}</p>
                <p className="text-gray-700">{e.info2}</p>
                {e.activity && (
                  <p className="mt-3 text-sm text-gray-800"><span className="font-medium">Try this:</span> {e.activity}</p>
                )}
                <MiniActivity name={e.name} />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

// Inline mini-activities per emotion
const MiniActivity = ({ name }) => {
  switch (name) {
    case 'Joy':
      return <JoyTimer />;
    case 'Gratitude':
      return <GratitudeTap />;
    case 'Calm':
      return <BreathBox />;
    case 'Sadness':
      return <SadnessSoothing />;
    case 'Anger':
      return <AngerRelease />;
    case 'Anxiety':
      return <FiveFourThreeTwoOne />;
    case 'Hope':
      return <NextSmallStep />;
    case 'Loneliness':
      return <WarmMessage />;
    case 'Pride':
      return <SelfKudos />;
    default:
      return null;
  }
};

const JoyTimer = () => {
  const [seconds, setSeconds] = useState(() => Number(localStorage.getItem('joy_seconds')) || 10);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!running) return;
    if (seconds === 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [running, seconds]);
  useEffect(() => {
    localStorage.setItem('joy_seconds', String(seconds));
    if (seconds === 0) { setRunning(false); setDone(true); }
  }, [seconds]);
  const reset = () => { setSeconds(10); setRunning(false); setDone(false); };
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <button onClick={() => setRunning(true)} className="px-3 py-1 text-sm bg-white border rounded">Start 10s smile</button>
        <button onClick={reset} className="px-2 py-1 text-sm border rounded bg-gray-100">Reset</button>
        <span className="text-sm text-gray-700">{seconds}s</span>
      </div>
      <div className="mt-2 h-2 bg-white/60 rounded overflow-hidden">
        <div className="h-2 bg-yellow-400 rounded" style={{ width: `${(10 - seconds) * 10}%` }} />
      </div>
      {done && (
        <div className="mt-2 text-sm text-green-700 animate-pulse">Great job! 😊</div>
      )}
    </div>
  );
};

const GratitudeTap = () => {
  const prompts = [
    'A person who helped me',
    'A small comfort nearby',
    'Something I learned',
    'Nature I can notice',
    'A skill I’m improving',
    'One thing about my body'
  ];
  const [selected, setSelected] = useState(() => {
    try { return JSON.parse(localStorage.getItem('gratitude_tap') || '[]'); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem('gratitude_tap', JSON.stringify(selected)); }, [selected]);
  const toggle = (p) => setSelected((arr) => arr.includes(p) ? arr.filter(x => x !== p) : [...arr, p]);
  const roll = () => {
    const p = prompts[Math.floor(Math.random() * prompts.length)];
    if (!selected.includes(p)) setSelected((arr) => [...arr, p]);
  };
  const reset = () => setSelected([]);
  const count = selected.length;
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {prompts.map((p) => (
          <button
            key={p}
            onClick={() => toggle(p)}
            className={`px-2 py-1 text-xs border rounded ${selected.includes(p) ? 'bg-emerald-100 border-emerald-300' : 'bg-white'}`}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-gray-700">
        <button onClick={roll} className="px-2 py-1 border rounded bg-white">Roll one</button>
        <button onClick={reset} className="px-2 py-1 border rounded bg-gray-100">Reset</button>
        <span>{count}/3 tapped</span>
        <div className="w-24 h-1 bg-gray-200 rounded overflow-hidden"><div className="h-1 bg-emerald-500" style={{ width: `${Math.min(count,3)/3*100}%` }} /></div>
        {count >= 3 && <span className="text-emerald-700">Nice! Consider sharing one with someone.</span>}
      </div>
    </div>
  );
};

const BreathBox = () => {
  const [phase, setPhase] = useState('Ready');
  const timer = useRef(null);
  const start = () => {
    clearTimeout(timer.current);
    setPhase('Inhale 4');
    timer.current = setTimeout(() => { setPhase('Hold 2'); }, 4000);
    timer.current = setTimeout(() => { setPhase('Exhale 6'); }, 6000);
    timer.current = setTimeout(() => { setPhase('Done'); }, 12000);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <button onClick={start} className="px-3 py-1 text-sm bg-white border rounded">Start breath</button>
        <span className="text-sm text-gray-700">{phase}</span>
      </div>
      <div className="mt-2 h-16 w-16 rounded-full border-2 border-gray-300 flex items-center justify-center transition-all duration-1000"
        style={{ transform: phase.startsWith('Inhale') ? 'scale(1.2)' : phase.startsWith('Exhale') ? 'scale(0.9)' : 'scale(1)' }}>
        <span className="text-xs text-gray-600">breath</span>
      </div>
    </div>
  );
};

const SelfCompassionNote = () => {
  const templates = [
    'This is hard, and I am doing my best.',
    'Others feel this way too; I am not alone.',
    'What would I say to a friend right now?'
  ];
  const [text, setText] = useState(() => localStorage.getItem('self_compassion') || '');
  useEffect(() => { localStorage.setItem('self_compassion', text); }, [text]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <div className="mt-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Write a kind note to yourself" className="w-full rounded border bg-white px-2 py-1 text-sm" />
      <div className="mt-2 flex flex-wrap gap-2">
        {templates.map((t) => (
          <button key={t} onClick={() => setText((v) => (v ? v + ' ' : '') + t)} className="px-2 py-1 text-xs border rounded bg-gray-100">{t}</button>
        ))}
      </div>
      <div className="mt-1 text-xs text-gray-600">{words} words</div>
    </div>
  );
};

const SadnessSoothing = () => {
  const [round, setRound] = useState(0);
  const [selected, setSelected] = useState('hand');
  const steps = [
    'Place a hand on your chest and breathe slowly x5.',
    'Name the feeling and what it cares about.',
    'Offer yourself one kind sentence.'
  ];
  const actions = {
    hand: 'Hand on chest',
    hug: 'Gentle self-hug',
    warmth: 'Warm drink/blanket'
  };
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2 text-xs">
        {Object.entries(actions).map(([k, label]) => (
          <button key={k} onClick={() => setSelected(k)} className={`px-2 py-1 border rounded ${selected===k ? 'bg-blue-100' : 'bg-white'}`}>{label}</button>
        ))}
      </div>
      <div className="mt-3 text-sm text-gray-700">{steps[Math.min(round, steps.length-1)]}</div>
      <div className="mt-2 flex items-center gap-2">
        <button onClick={() => setRound((r)=> Math.min(r+1, steps.length))} className="px-3 py-1 text-sm bg-white border rounded">Next</button>
        <button onClick={() => setRound(0)} className="px-2 py-1 text-sm bg-gray-100 border rounded">Restart</button>
        <span className="text-sm text-gray-700">Step {Math.min(round+1, steps.length)}/{steps.length}</span>
      </div>
      <div className="mt-2 h-1.5 bg-white/60 rounded overflow-hidden"><div className="h-1.5 bg-indigo-400" style={{ width: `${((Math.min(round, steps.length-1))/ (steps.length-1)) * 100}%` }} /></div>
    </div>
  );
};

const AngerRelease = () => {
  const [cycles, setCycles] = useState(() => Number(localStorage.getItem('anger_cycles')) || 0);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const phrases = [
    'No is a complete sentence.',
    'I can pause and respond later.',
    'My needs matter too.',
    'I will address this when calm.',
    'Please speak to me respectfully.'
  ];
  useEffect(() => { localStorage.setItem('anger_cycles', String(cycles)); }, [cycles]);
  const speak = () => {
    try {
      const utter = new SpeechSynthesisUtterance(phrases[phraseIdx]);
      window.speechSynthesis?.speak(utter);
    } catch {}
  };
  return (
    <div className="mt-3">
      <div className="text-sm text-gray-700">Tense fists for 3s, release for 3s. Repeat.</div>
      <div className="mt-2 flex items-center gap-2">
        <button onClick={() => setCycles((c) => Math.min(c + 1, 10))} className="px-3 py-1 text-sm bg-white border rounded">Add cycle</button>
        <button onClick={() => setCycles(0)} className="px-2 py-1 text-sm bg-gray-100 border rounded">Reset</button>
        <span className="text-sm text-gray-700">{cycles}/10</span>
      </div>
      <div className="mt-2 h-1.5 bg-white/60 rounded overflow-hidden"><div className="h-1.5 bg-rose-400" style={{ width: `${(cycles/10)*100}%` }} /></div>
      <div className="mt-3 text-sm text-gray-700">Boundary rehearsal:</div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex-1 text-sm bg-white border rounded px-2 py-1">{phrases[phraseIdx]}</div>
        <button onClick={() => setPhraseIdx((i) => (i + 1) % phrases.length)} className="px-2 py-1 text-xs bg-white border rounded">Next</button>
        <button onClick={speak} className="px-2 py-1 text-xs bg-white border rounded">Speak</button>
      </div>
    </div>
  );
};

const FiveFourThreeTwoOne = () => {
  const [checks, setChecks] = useState({ s5: 0, s4: 0, s3: 0, s2: 0, s1: 0 });
  const inc = (k, max) => setChecks((c) => ({ ...c, [k]: Math.min(c[k] + 1, max) }));
  const total = checks.s5 + checks.s4 + checks.s3 + checks.s2 + checks.s1;
  return (
    <div className="mt-3 grid grid-cols-5 gap-1 text-center text-xs">
      <button onClick={() => inc('s5', 5)} className="border bg-white rounded px-1 py-1">5 see ({checks.s5})</button>
      <button onClick={() => inc('s4', 4)} className="border bg-white rounded px-1 py-1">4 feel ({checks.s4})</button>
      <button onClick={() => inc('s3', 3)} className="border bg-white rounded px-1 py-1">3 hear ({checks.s3})</button>
      <button onClick={() => inc('s2', 2)} className="border bg-white rounded px-1 py-1">2 smell ({checks.s2})</button>
      <button onClick={() => inc('s1', 1)} className="border bg-white rounded px-1 py-1">1 taste ({checks.s1})</button>
      <div className="col-span-4 mt-2 h-1 bg-gray-200 rounded overflow-hidden"><div className="h-1 bg-sky-500" style={{ width: `${(total/15)*100}%` }} /></div>
      <button onClick={() => setChecks({ s5:0, s4:0, s3:0, s2:0, s1:0 })} className="mt-1 px-2 py-1 border rounded bg-white">Reset</button>
    </div>
  );
};

const NextSmallStep = () => {
  const [step, setStep] = useState(() => localStorage.getItem('next_step') || '');
  const [done, setDone] = useState(false);
  const [countdown, setCountdown] = useState(0);
  useEffect(() => { localStorage.setItem('next_step', step); }, [step]);
  useEffect(() => {
    if (!countdown) return;
    const id = setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [countdown]);
  return (
    <div className="mt-3 flex flex-col md:flex-row md:items-center gap-2">
      <input value={step} onChange={(e) => setStep(e.target.value)} placeholder="One 5-minute step" className="w-full md:flex-1 rounded border bg-white px-2 py-1 text-sm" />
      <div className="flex items-center gap-2">
        <button onClick={() => setCountdown(300)} disabled={!step} className="px-3 py-1 text-sm bg-white border rounded disabled:opacity-50 whitespace-nowrap">Start 5m</button>
        <button onClick={() => setDone(true)} disabled={!step} className="px-3 py-1 text-sm bg-white border rounded disabled:opacity-50 whitespace-nowrap">Done</button>
        {countdown > 0 && <span className="text-sm text-sky-700 whitespace-nowrap">{Math.floor(countdown/60)}:{String(countdown%60).padStart(2,'0')}</span>}
        {done && <span className="text-sm text-green-700 whitespace-nowrap">Nice!</span>}
      </div>
    </div>
  );
};

const WarmMessage = () => {
  const templates = [
    'Hey, thinking of you. Want to catch up for 10 minutes sometime today or this week?',
    'Hi! Would you like to go for a short walk or call later?',
    'I appreciate you. Free for a quick chat soon?'
  ];
  const [idx, setIdx] = useState(0);
  const msg = templates[idx];
  return (
    <div className="mt-3 flex flex-col md:flex-row md:items-center gap-2">
      <input readOnly value={msg} className="w-full md:flex-1 rounded border bg-white px-2 py-1 text-sm" />
      <div className="flex items-center gap-2">
        <button onClick={() => setIdx((i) => (i + 1) % templates.length)} className="px-3 py-1 text-sm bg-white border rounded whitespace-nowrap">Shuffle</button>
        <button onClick={() => navigator.clipboard.writeText(msg)} className="px-3 py-1 text-sm bg-white border rounded whitespace-nowrap">Copy</button>
      </div>
    </div>
  );
};

const SelfKudos = () => {
  const [rating, setRating] = useState(0);
  return (
    <div className="mt-3 flex items-center gap-1">
      {[1,2,3,4,5].map((i) => (
        <button key={i} onClick={() => setRating(i)} className={`h-6 w-6 rounded-full border ${i <= rating ? 'bg-yellow-300' : 'bg-white'}`} />
      ))}
      <span className="ml-2 text-xs text-gray-700">Give yourself some stars</span>
    </div>
  );
};

export default Home;


