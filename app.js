import { firebaseConfig } from './config.js';
const V = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-';
const $ = id => document.getElementById(id);
const page = document.body.dataset.page;
const say = t => { if ($('msg')) $('msg').textContent = t; };
const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text, className: cls || '' });

if (page !== 'home') start().catch(e => say('Something went wrong: ' + e.message));

async function start() {
  if (firebaseConfig.apiKey === 'PASTE_HERE') return say('Setup needed: add your Firebase details to config.js (see SETUP.md).');
  const [A, au, fs] = await Promise.all(['app', 'auth', 'firestore'].map(m => import(V + m + '.js')));
  const app = A.initializeApp(firebaseConfig), auth = au.getAuth(app), db = fs.getFirestore(app);
  const run = fn => async () => { try { say(''); await fn(); } catch (e) { say(e.message); } };
  let signingUp = false;

  const saveProfile = user => {
    const role = $('role').value;
    return fs.setDoc(fs.doc(db, 'users', user.uid), {
      name: $('name').value.trim() || user.email, email: user.email, role,
      status: role === 'partner' ? 'pending' : 'approved'
    });
  };

  if (page === 'login') {
    if (location.hash === '#partner') $('role').value = 'partner';
    $('login').onclick = run(() => au.signInWithEmailAndPassword(auth, $('email').value, $('pass').value));
    $('signup').onclick = run(async () => {
      if (!$('name').value.trim()) throw new Error('Enter your name to sign up.');
      signingUp = true;
      try {
        const { user } = await au.createUserWithEmailAndPassword(auth, $('email').value, $('pass').value);
        await saveProfile(user);
        await show(user);
      } finally { signingUp = false; }
    });
    $('reset').onclick = run(async () => { await au.sendPasswordResetEmail(auth, $('email').value); say('Check your email for a reset link.'); });
    $('logout').onclick = run(() => au.signOut(auth));
  }

  async function show(user) {
    const isAdmin = user ? (await fs.getDoc(fs.doc(db, 'admins', user.uid))).exists() : false;
    let me = null;
    if (user) {
      const ref = fs.doc(db, 'users', user.uid);
      let snap = await fs.getDoc(ref);
      if (!snap.exists()) { await saveProfile(user); snap = await fs.getDoc(ref); }
      me = snap.data();
    }
    if (page === 'login') account(user, me, isAdmin); else care(user, me, isAdmin);
  }

  function account(user, me, isAdmin) {
    $('auth').hidden = !!user; $('dash').hidden = !user; $('admin').hidden = !isAdmin;
    if (!user) return;
    $('hello').textContent = 'Hello, ' + me.name;
    $('status').textContent = isAdmin ? 'You are the owner.' :
      me.role === 'customer' ? 'Your customer account is ready.' :
      me.status === 'approved' ? 'Your partner account is approved.' :
      me.status === 'rejected' ? 'Your partner request was not approved.' :
      'Your partner request is waiting for approval.';
    if (isAdmin) partners().catch(e => say(e.message));
  }

  async function partners() {
    const list = await fs.getDocs(fs.query(fs.collection(db, 'users'), fs.where('role', '==', 'partner')));
    $('partners').replaceChildren(...list.docs.map(d => {
      const p = d.data(), box = el('div', `${p.name} (${p.email}): ${p.status}\n`, 'item');
      for (const [label, status] of [['Approve', 'approved'], ['Reject', 'rejected']]) {
        const b = el('button', label, status === 'rejected' ? 'alt' : '');
        b.onclick = run(async () => { await fs.updateDoc(d.ref, { status }); await partners(); });
        box.append(b);
      }
      return box;
    }));
    if (list.empty) $('partners').textContent = 'No partner requests yet.';
  }

  async function care(user, me, isAdmin) {
    $('ask').hidden = !user || isAdmin; $('listTitle').hidden = !user;
    $('tickets').replaceChildren();
    say(user ? '' : 'Log in to send a request and see replies.');
    if (!user) return;
    const col = fs.collection(db, 'tickets');
    const load = async () => {
      const res = await fs.getDocs(isAdmin ? col : fs.query(col, fs.where('uid', '==', user.uid)));
      $('tickets').replaceChildren(...res.docs.map(d => {
        const t = d.data(), box = el('div', `${t.subject} (from ${t.name})\n${t.text}\n\nReply: ${t.reply || 'waiting'}`, 'item');
        if (isAdmin) {
          const input = el('textarea', t.reply || ''), b = el('button', 'Send reply');
          b.onclick = run(async () => { await fs.updateDoc(d.ref, { reply: input.value }); await load(); });
          box.append(input, b);
        }
        return box;
      }));
    };
    $('send').onclick = run(async () => {
      const subject = $('subject').value.trim(), text = $('text').value.trim();
      if (!subject || !text) throw new Error('Fill in both boxes.');
      await fs.addDoc(col, { uid: user.uid, name: me.name, subject, text });
      $('subject').value = $('text').value = '';
      await load(); say('Request sent.');
    });
    await load();
  }

  au.onAuthStateChanged(auth, user => {
    if (signingUp) return;
    if (page === 'login') $('auth').hidden = !!user;
    show(user).catch(e => say(e.message));
  });
}
