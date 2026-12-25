// Screens: everything that turns the state in data.js into HTML. render() redraws the current screen.
// ---- views
const langPicker = () => `<select class="lang" onchange="setLang(this.value)" aria-label="${t('Language')}">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === lang ? 'selected' : ''}>${v}</option>`).join('')}</select>`;

function login_() {
  const m = authMode, up = m === 'up';
  return `<h1 style="font-size:var(--fs-2xl);margin-top:40px">🏸 Badminton</h1>${lostSession && m === 'in' ? `<p class="mut" role="status">${t('You were signed out. Please log in again.')}</p>` : ''}<p class="mut">${up ? t('Create your account') : m === 'reset' ? t('Reset your password') : m === 'link' ? t('We email you a link that logs you in, no password needed.') : t('Log in to see the scores')}</p>
    <form onsubmit="authForm(event)">
      ${up ? `<input type="text" name="username" placeholder="${t('Username (3-20 letters, numbers, . _)')}" required pattern="[A-Za-z0-9_.]{3,20}" title="${t('3-20 letters, numbers, dot or underscore')}" autocapitalize="none" autocomplete="username">` : ''}
      ${up ? `<select name="player" aria-label="${t('Which player are you?')}"><option value="">${t("I'm a new player")}</option>${unclaimed.map(p => `<option value="${p.id}">${t("I'm {name}", { name: esc(p.name) })}</option>`).join('')}</select>` : ''}
      ${up ? `<input type="email" name="email" placeholder="${t('Email')}" required autocomplete="email">`
           : m === 'reset' || m === 'link' ? `<input type="email" name="login" placeholder="${t('Email')}" required autocomplete="email" ${m === 'link' ? 'autofocus' : ''}>`
           : `<input type="text" name="login" placeholder="${t('Username or email')}" value="${esc(lastLogin())}" required autocapitalize="none" autocomplete="username" ${lastLogin() ? '' : 'autofocus'}>`}
      ${m === 'reset' || m === 'link' ? '' : `<div class="pw"><input type="password" name="password" placeholder="${t('Password (6+ characters)')}" required minlength="6" autocomplete="${up ? 'new-password' : 'current-password'}" ${m === 'in' && lastLogin() ? 'autofocus' : ''}>
        <button type="button" class="link" onclick="const i=this.previousElementSibling;i.type=i.type==='password'?'text':'password';this.textContent=i.type==='password'?'👁':'🙈'" aria-label="${t('Show password')}">👁</button></div>`}
      <p class="msg" role="alert"></p>
      <button class="primary" type="submit">${up ? t('Create account') : m === 'reset' ? t('Send reset link') : m === 'link' ? t('Email me a login link') : t('Log in')}</button>
    </form>
    <div class="actions">${m === 'in' ? `<button class="link" onclick="setAuthMode('up')">${t('Create an account')}</button>
      <button class="link" onclick="setAuthMode('reset')">${t('Forgot password?')}</button></div>
    <div class="actions" style="margin-top:0"><button class="link" onclick="setAuthMode('link')">✉️ ${t('Log in with an email link instead')}</button>` : `<button class="link" onclick="setAuthMode('in')">${t('Back to log in')}</button>`}</div>
    <div class="actions">${langPicker()}</div>`;
}

// Profile: a card with quick links, then a short settings list; each row opens its own small panel (one at a time)
function profileView() {
  const mine = db.players.find(p => p.user === session.user.id), an = analyse(db.days, db.players), ms = mine && stats(db.days.flatMap(d => d.matches)).find(r => r.id === mine.id);
  const pst = mine && ms && { rating: ratingOf(an, mine.id), p: ms.p, w: ms.w };
  const row = (k, icon, label, value) => `<button class="srow" data-row="${k}" aria-expanded="${profPanel === k}" onclick="profPanel=profPanel==='${k}'?'':'${k}';render()"><span>${icon} ${label}</span><span class="mut">${value} ${profPanel === k ? '▾' : '›'}</span></button>`;
  const panel = (k, html) => profPanel === k ? `<div class="spanel">${html}</div>` : '';
  const games = mine ? slideDates().map(d => { const a = answerOf(mine.id, d), open = rsvpPhase(d) === 'open' || runs(d);
    return `<div class="member"><span>${esc(niceDate(d))} · ${hhmm(playMinsOn(d))}${extraOf(d) ? ` <span class="tag">${t('Extra game')}</span>` : ''}</span>
      ${open ? `<span class="seg mini"><button class="${a === 'in' ? 'on' : ''}" onclick="setRsvp(${mine.id}, ${a === 'in' ? 'null' : "'in'"}, '${d}')">✅</button><button class="${a === 'out' ? 'on' : ''}" onclick="setRsvp(${mine.id}, ${a === 'out' ? 'null' : "'out'"}, '${d}')">❌</button></span>` : `<span class="mut">🔒</span>`}</div>`; }).join('') : '';
  return `<div class="top"><button class="link" onclick="go(prevView)">← ${t('Back')}</button></div><h1>${t('Your profile')}</h1>
    ${mine ? `<div class="card" style="margin-bottom:16px"><div style="display:flex;align-items:center;gap:14px">${av(mine.id, 64)}
      <div style="flex:1;min-width:0"><b style="font-size:var(--fs-lg)">${esc(mine.name)}</b><div class="mut" style="margin:0">@${esc(me.username || '')} · ${isAdmin() ? t('admin') : t('Member')}</div></div>
      <button onclick="avatar(${mine.id})" aria-label="${t('Change photo')}">📷 ${t('Change photo')}</button></div>
      ${pst ? `<div class="tiles" style="margin-top:12px"><div class="tile"><b>${ratingHidden(mine.id) ? '🙈' : Math.round(pst.rating)}</b>${t('Rating')}</div><div class="tile"><b>${pst.p}</b>${t('matches')}</div><div class="tile"><b>${pst.p ? Math.round(100 * pst.w / pst.p) : 0}%</b>${t('win rate')}</div></div>` : ''}
      <div class="quick"><button onclick="statsId=${mine.id};go('stats')">📊 ${t('My stats')}</button><button onclick="profPanel=profPanel==='games'?'':'games';render()">📅 ${t('My next games')}</button><button onclick="photosTab='receipts';go('photos')">🧾 ${t('Receipts')}</button></div>
      ${profPanel === 'games' ? `<div class="spanel" style="margin-top:10px">${games}</div>` : ''}</div>` : ''}
    <h2 class="sgroup">${t('Appearance')}</h2><div class="card slist">
      ${row('lang', '🌐', t('Language'), LANGS[lang])}${panel('lang', `<label class="field" style="margin:0">${langPicker()}</label>`)}
      ${row('colors', '🎨', t('Colours'), colorName(colorsPref()))}${panel('colors', `<div class="swatches" role="group" aria-label="${t('Colours')}">${Object.entries(COLORS).map(([k, [a, b]]) => `<button aria-pressed="${colorsPref() === k}" onclick="setColors('${k}')"><i style="--a:${a};--b:${b}"></i>${colorName(k)}</button>`).join('')}</div>`)}
      ${colorsPref() !== 'green' ? '' : row('theme', '🌗', t('Theme'), { auto: t('Auto'), light: t('Light'), dark: t('Dark') }[themePref()])}${colorsPref() !== 'green' ? '' : panel('theme', `<div class="seg" style="margin:0">${[['auto', t('Auto')], ['light', t('Light')], ['dark', t('Dark')]].map(([k, l]) => `<button class="${themePref() === k ? 'on' : ''}" onclick="setTheme('${k}')">${l}</button>`).join('')}</div>`)}</div>
    <h2 class="sgroup">${t('Privacy and fun')}</h2><div class="card slist">
      ${row('share', '🔓', t('Share my stats'), me.share_stats !== false ? t('On') : t('Off'))}${panel('share', `<label class="check"><input type="checkbox" role="switch" ${me.share_stats !== false ? 'checked' : ''} onchange="setShare(this.checked)">
        <span>${t('Share my rating and stats with the others')}<br><small class="mut">${t('The leaderboards always show results.')}</small></span></label>`)}
      ${row('hiderating', '🙈', t('Hide my rating'), me.hide_rating ? t('On') : t('Off'))}${panel('hiderating', `<label class="check"><input type="checkbox" role="switch" ${me.hide_rating ? 'checked' : ''} onchange="setHideRating(this.checked)">
        <span>${t('Hide my rating number and rank, also from me')}<br><small class="mut">${t('Badges, results and the fun stats stay. Turn it off any time.')}</small></span></label>`)}
      ${row('fx', '🎉', t('Confetti and sound'), fxOn() ? t('On') : t('Off'))}${panel('fx', `<label class="check"><input type="checkbox" role="switch" ${fxOn() ? 'checked' : ''} onchange="setFx(this.checked);render()">
        <span>${t('Confetti and sound when a match is recorded')}</span></label>`)}</div>
    <h2 class="sgroup">${t('Account')}</h2><div class="card slist">
      <div class="srow static"><span>✉ ${t('Email')}</span><span class="mut">${esc(session.user.email || '')}</span></div>
      ${row('password', '🔒', t('Password'), t('Change'))}${panel('password', `<h2 style="margin:0 0 8px">${t('New password')}</h2><form onsubmit="newPassword(event)">
        <input type="password" name="password" placeholder="${t('New password (6+ characters)')}" required minlength="6" autocomplete="new-password">
        <p class="msg" role="alert"></p><button class="primary" type="submit">${t('Save password')}</button></form>`)}
      ${row('help', '❔', t('Help and tour'), '')}${panel('help', `<button class="add" style="margin:0 0 8px" onclick="showHelp()">${t('How it works')}</button><button class="add" style="margin:0" onclick="startTour()">▶ ${t('Show me around')}</button>`)}
      <button class="srow" onclick="logout()"><span>⎋ ${t('Log out')}</span><span class="mut">›</span></button></div>
    <p class="mut" style="text-align:center">${t('Member since')}: ${esc(niceDate(String(session.user.created_at || '').slice(0, 10) || tzParts().date, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>`;
}

function rsvpCard(date = nextPlayDate(), first = true) {
  const mine = db.players.find(p => p.user === session.user.id), act_ = db.players.filter(p => !p.removed), admin = runs(date);
  const ans = id => answerOf(id, date), icon = id => ({ in: '✅', out: '❌' }[ans(id)] || '⏳');
  const by = deadlineText(date), phase = rsvpPhase(date), late = mine && unlockOf(mine.id, date), locked = phase !== 'open' && !admin && !(late && late.opened);
  if (phase === 'hidden' && !admin && !(late && late.opened)) return '';
  const asks = admin ? unlocks.filter(u => u.day_date === date && !u.opened && player(u.player_id)) : [];
  const n = act_.filter(p => ans(p.id) === 'in').length;
  const open = rsvpIsOpen(date);
  return `<div class="card rsvp ${dayTint(date)}" data-day="${date}"><div class="rhead"><div><div class="mut" style="margin:0;font-size:var(--fs-sm)">${first ? t('Next match day') : extraOf(date) ? t('Extra game') : t('Later')}</div><b>${niceDate(date)}${extraOf(date) && extraOf(date).play_time ? ' · ' + hhmm(playMinsOn(date)) : ''}</b>${movedNote(date)}<span class="mut rcount">${t('{n} in', { n })}${(m => m > 0 && m <= 60 && mine && !ans(mine.id) ? ` · <b class="soon">${t('closes in {n} min', { n: Math.ceil(m) })}</b>` : '')(phase === 'open' ? closesIn(date) : 0)}</span></div>
      <span><button class="link" onclick="shareSignup('${date}')" aria-label="${t('Share on WhatsApp')}" title="${t('Share on WhatsApp')}">💬</button><button class="link" onclick="go('calendar')" aria-label="${t('Calendar')}">📅</button><button class="link" onclick="toggleRsvp('${date}')" aria-expanded="${open}">${open ? '▴' : '▾'} ${t('Details')}</button></span></div>
    ${(h => h ? `<p class="mut hostline hang">🔑 ${h.user_id === session.user.id && hostOn(date) ? t('You are the host today: you run the night like an admin.') : t('Host: {name}', { name: hostName(h) })}</p>` : '')(dayHosts.find(x => x.day_date === date))}
    ${extraOf(date) && canCallOff(date) ? `<button class="link" onclick="callOff('${date}', true)">🚫 ${t('Cancel this game')}</button>` : ''}
    ${mine && locked ? `<p class="mut hang" style="margin:8px 0 0">🔒 ${t('Answers closed at {time}.', { time: by })}</p>
      ${late ? `<p class="mut hang" style="margin:4px 0 0">⏳ ${t('You asked an admin to open it for you.')}</p>` : `<button class="link" onclick="askUnlock(${mine.id}, '${date}')">🔓 ${t('Ask an admin to change my answer')}</button>`}` : ''}
    ${mine && late && late.opened && phase !== 'open' ? `<p class="mut hang" style="margin:8px 0 0">🔓 ${t('An admin opened the sign-up for you.')}</p>` : ''}
    ${asks.map(u => `<div class="unlockreq"><span class="hang">🔓 ${t('{name} asks to change their answer.', { name: name(u.player_id) })}</span><button class="link" onclick="openUnlock(${u.player_id}, '${date}')">${t('Open for {name}', { name: name(u.player_id) })}</button></div>`).join('')}
    ${mine && !locked ? `<div class="seg"><button class="${ans(mine.id) === 'in' ? 'on' : ''}" onclick="setRsvp(${mine.id}, ${ans(mine.id) === 'in' ? 'null' : "'in'"}, '${date}')">✅ ${t("I'm in")}</button>
      <button class="${ans(mine.id) === 'out' ? 'on' : ''}" onclick="setRsvp(${mine.id}, ${ans(mine.id) === 'out' ? 'null' : "'out'"}, '${date}')">❌ ${t("I'm out")}</button></div>` : ''}
    ${open ? `<div class="chips">${act_.map(p => admin ? `<button class="chip ${ans(p.id) || ''}" onclick="cycleRsvp(${p.id}, '${date}')" aria-label="${t('Answer for {name}', { name: esc(p.name) })}">${av(p.id, 22)} ${esc(p.name)} ${icon(p.id)}</button>`
      : `<span class="chip ${ans(p.id) || ''}">${av(p.id, 22)} ${esc(p.name)} ${icon(p.id)}</span>`).join('')}</div>
    <p class="mut" style="margin:6px 0 0">${by && !locked ? t('Answer before {time}.', { time: by }) + ' ' : ''}${t('The list below fills itself: players who are in first.')}${admin ? ' ' + t('Admins can tap a name to answer for them.') : ''}</p>
    ${admin && rsvps.some(x => x.day_date === date) ? `<button class="link danger" onclick="resetRsvps('${date}')">↺ ${t('Reset answers')}</button>` : ''}
    ${pushOn ? `<div><span class="mut">🔔 ${t('Notifications on')}</span> <button class="link" onclick="pushTest()">${t('Send a test')}</button> <button class="link" onclick="pushToggle()">${t('Turn off')}</button></div>`
      : pushOn === false ? `<button class="link" onclick="pushToggle()">🔔 ${t('Notify me on play days')}</button>`
      : `<button class="link" onclick="remindMe()">🔔 ${t('Remind me every {day}', { day: dayName(sched ? sched.dow : 4) })}</button>${/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? `<p class="mut" style="margin:4px 0 0">${t('On iPhone: Share → Add to Home Screen, then open the app from there to get notifications.')}</p>` : ''}`}` : ''}</div>`;
}

// the play days in the swipe cards (a member no longer sees today's card once the sign-up is hidden)
const slideDates = () => upcomingPlayDates(3).filter(d => runs(d) || rsvpPhase(d) !== 'hidden');
const dayTint = d => extraOf(d) ? 'extra' : 'regular';
// a later play day: everyone's answers for that day, players who are in first (read-only)
function laterList(d) {
  const rank = id => ({ in: 0, out: 2 }[answerOf(id, d)] ?? 1), icon = id => ({ in: '✅', out: '❌' }[answerOf(id, d)] || '⏳');
  const ps = db.players.filter(p => !p.removed).sort((x, y) => rank(x.id) - rank(y.id));
  return `<p class="mut" style="margin:4px 0 8px">${t('Answers for {date}. The playing order is set on the day itself.', { date: esc(niceDate(d)) })}</p>
    <ol>${ps.map((p, i) => `<li class="row ${rank(p.id) === 2 ? 'bench' : ''}"><span class="slot">${rank(p.id) === 0 ? i + 1 : ''}</span><span class="ph">${av(p.id, 36)}</span><span class="nm">${icon(p.id)} ${esc(p.name)}</span></li>`).join('')}</ol>`;
}
// the next 3 play days side by side: swipe left and right; the dots show where you are
function rsvpSlides() {
  const cards = slideDates().map((d, k) => rsvpCard(d, k === 0)), mine = db.players.find(p => p.user === session.user.id);
  if (cards.length < 2) return cards.join('');
  return `<div class="slides" onpointerdown="const k=[...this.children].indexOf(event.target.closest('.slide'));if(k>=0)slideIdx=k" onscroll="onSlides(this)">${cards.map(c => `<div class="slide">${c}</div>`).join('')}</div>
    <div class="daychips" role="group" aria-label="${t('Play days')}">${slideDates().map((d, k) => `<button aria-pressed="${k === slideIdx}" onclick="slideTo(${k})">${esc(niceDate(d, { weekday: 'short', day: 'numeric' }))}${mine && !answerOf(mine.id, d) && rsvpPhase(d) === 'open' ? `<i class="todo" title="${t('not answered yet')}"></i><span class="sr">${t('not answered yet')}</span>` : ''}</button>`).join('')}</div>`;
}

// month calendar: weekly play days are highlighted; admins tap a date to add an extra day or cancel a normal one
function calledOffCards() {
  return playDates.filter(p => p.kind === 'extra' && p.called_off && p.day >= tzParts().date).sort((x, y) => x.day < y.day ? -1 : 1)
    .map(p => `<div class="card invite off hang">🚫 ${t('The extra game on {date} at {time} is cancelled.', { date: esc(niceDate(p.day)), time: esc(hhmm(playMinsOn(p.day))) })}
      ${canCallOff(p.day) ? `<button class="link" onclick="callOff('${p.day}', false)">↺ ${t('Bring the game back')}</button>` : ''}</div>`).join('');
}
function inviteCards() {
  const mine = db.players.find(p => p.user === session.user.id), by = p => esc((members.find(m => m.id === p.created_by) || {}).username || '?');
  return invites().map(p => `<div class="card invite" data-day="${p.day}"><div>🏸 <b>${t('Extra game')}</b> · ${esc(niceDate(p.day))} ${sched ? esc(hhmm(playMinsOn(p.day))) : ''}${movedNote(p.day)}
      <div class="mut" style="margin:2px 0 8px">${t('Added by {name}. Do you want to join?', { name: by(p) })} ${t('Answer before {time}.', { time: esc(deadlineText(p.day)) })} · ${t('{n} in', { n: rsvps.filter(r => r.day_date === p.day && r.status === 'in').length })}</div></div>
    <div class="seg"><button onclick="setRsvp(${mine.id}, 'in', '${p.day}')">✅ ${t("I'm in")}</button><button onclick="setRsvp(${mine.id}, 'out', '${p.day}')">❌ ${t("I'm out")}</button></div>
    <button class="link wa" onclick="shareExtra('${p.day}')">💬 ${t('Share on WhatsApp')}</button></div>`).join('');
}

function calendarView() {
  const now = tzParts(), [Y, M] = (calMonth || now.date.slice(0, 7)).split('-').map(Number), admin = isAdmin();
  const first = new Date(Date.UTC(Y, M - 1, 1)), lead = (first.getUTCDay() + 6) % 7, count = new Date(Date.UTC(Y, M, 0)).getUTCDate();
  const title = first.toLocaleDateString(LOCALE[lang], { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const played = new Set(db.days.filter(d => d.started).map(d => d.date));
  const head = [1, 2, 3, 4, 5, 6, 0].map(d => `<div class="wd">${esc(dayName(d).slice(0, 2))}</div>`).join('');
  const cells = Array.from({ length: lead }, () => '<div></div>').concat(Array.from({ length: count }, (_, i) => {
    const iso = `${Y}-${String(M).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`, k = markOf(iso);
    const cls = ['d', isPlayDate(iso) ? 'play' : '', k === 'extra' ? (extraOf(iso).called_off ? 'xoff' : 'extra') : '', k === 'cancelled' ? 'off' : '', iso === now.date ? 'today' : '', played.has(iso) ? 'dot' : ''].join(' ');
    if (admin && iso < now.date) return `<button class="${cls}" onclick="backfill('${iso}')" aria-label="${esc(niceDate(iso, { weekday: 'long', day: 'numeric', month: 'long' }))}">${i + 1}</button>`;
    const canTap = admin || (k === 'extra' && (playDates.find(p => p.day === iso) || {}).created_by === session.user.id) || (!k && sched && dowOf(iso) !== sched.dow);
    return canTap && iso >= now.date ? `<button class="${cls}" onclick="markDate('${iso}')" aria-label="${esc(niceDate(iso, { weekday: 'long', day: 'numeric', month: 'long' }))}">${i + 1}</button>` : `<div class="${cls}">${i + 1}</div>`;
  })).join('');
  return `<div class="top"><button class="link" onclick="go('play')">← ${t('Back')}</button></div><h1>📅 ${t('Calendar')}</h1>
    <div class="calnav"><button onclick="calShift(-1)" aria-label="${t('Previous month')}">‹</button><b>${esc(title)}</b><button onclick="calShift(1)" aria-label="${t('Next month')}">›</button></div>
    <div class="cal">${head}${cells}</div>
    <p class="mut legend"><span class="key play"></span>${t('Play day')} <span class="key extra"></span>${t('Extra play day')} <span class="key off"></span>${t('Cancelled')} <span class="key dot"></span>${t('Played')}</p>
    ${admin ? `<p class="mut">${t('Tap a date to add an extra play day or cancel a normal one.')} ${t('Tap an earlier date to add the results of a day that was played.')}</p>` : `<p class="mut">${t('Tap a free date to add an extra game; the others are asked if they join. Tap your own extra game to remove it.')}</p>`}`;
}

function backfillView() {
  const ids = bf.ids, cyc = ids.length === 4 ? C4 : ids.length === 5 ? C5 : null, who_ = id => `<button class="chip ${ids.includes(id) ? 'in' : ''}" onclick="bfWho(${id})" aria-pressed="${ids.includes(id)}">${av(id, 22)} ${name(id)}${ids.includes(id) ? ' ' + (ids.indexOf(id) + 1) : ''}</button>`;
  const rows = cyc ? Array.from({ length: bfRows() }, (_, i) => cycAt(ids.length, bf.res, i)).map(([t1, t2], i) => `<div class="card"><div>${t('Match {n}', { n: i + 1 })}: ${pair(slots(ids, t1))} <span class="mut">${t('vs')}</span> ${pair(slots(ids, t2))}</div>
    <div class="seg" style="margin-top:8px"><button class="${bf.res[i] === 1 ? 'on' : ''}" onclick="bfWin(${i},1)">${t('Team 1 Wins')}</button><button class="${bf.res[i] === 2 ? 'on' : ''}" onclick="bfWin(${i},2)">${t('Team 2 Wins')}</button></div></div>`).join('') : '';
  const saved = bf.editId ? [] : db.days.filter(d => d.date === bf.date && d.closed && d.matches.length);
  return `<div class="top"><button class="link" onclick="go('calendar')">← ${t('Back')}</button></div><h1>${bf.editId ? t('Edit match day') : t('Add an old match day')}</h1><p class="mut">${niceDate(bf.date)}</p>
    ${saved.map(d => `<div class="card" style="margin-bottom:12px"><b>${tp('{n} matches', d.matches.length)}</b> <span class="mut">· ${d.order.slice(0, d.mode).map(name).join(', ')}</span>
      <div class="actions" style="margin:8px 0 0"><button class="link" onclick="bfEdit(${d.id})">✎ ${t('Edit')}</button><button class="link danger" onclick="deleteDay(${d.id})">🗑 ${t('Delete')}</button></div></div>`).join('')}
    <p class="mut">${t('Who played? Pick 4 or 5 players, in the order they were listed.')}</p>
    <div class="chips">${db.players.filter(p => !p.removed || ids.includes(p.id)).map(p => who_(p.id)).join('')}</div>
    ${rows}${cyc ? `<button class="add" onclick="bfMore()">+ ${t('Add another match')}</button><p class="mut">${t('Set the winner of each match; matches are saved up to the first one left empty.')}</p><button class="primary" onclick="bfSave()" ${bf.res[0] ? '' : 'disabled'}>${t('Save this day')}</button>` : ''}`;
}

function setup(d) {
  const m = d.mode, o = d.order, first = nextTeams(d), admin = runs(d.date);
  const date = nextPlayDate(), ins = o.filter(id => answerOf(id, date) === 'in').length, auto = ins >= 3, icon = id => ({ in: '✅', out: '❌' }[answerOf(id, date)] || '⏳');
  const open = admin || startOpen(), arrange = admin || date === tzParts().date;
  // the swipe cards pick the day; the list below belongs to that day (the editable line-up only exists for the next match day)
  const sd = slideDates(), sel = slideIdx && sd[Math.min(slideIdx, sd.length - 1)] || date;
  const rowOf = (id, i) => `<li class="row ${i >= m ? 'bench' : ''}" data-rp="${id}">
        <span class="slot">${i + 1}</span>
        ${player(id).user === session.user.id ? `<button class="ph" onclick="avatar(${id})" aria-label="${t('Change your photo')}">${av(id, 36)}</button>` : `<span class="ph">${av(id, 36)}</span>`}
        <button class="nm" ${admin || player(id).user === session.user.id ? `onclick="rename(${id})" aria-label="${t('Rename {name}', { name: name(id) })}"` : 'tabindex="-1"'}>${icon(id)} ${name(id)}${admin || player(id).user === session.user.id ? ' ✎' : ''}${player(id).user ? '' : `<span class="tag">${t('no account')}</span>`}</button>
        ${arrange ? `<button onclick="move(${i},-1)" aria-label="${t('Move up')}" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button onclick="move(${i},1)" aria-label="${t('Move down')}" ${i === o.length - 1 ? 'disabled' : ''}>▼</button>` : ''}
        ${!admin && ownFreshGuest(player(id)) ? `<button class="danger" onclick="removePlayer(${id})" aria-label="${t('Remove {name}', { name: name(id) })}">✕</button>` : ''}</li>`;
  const idle = db.players.filter(p => !p.removed && !o.includes(p.id));
  // who plays with whom is shown from 15 minutes before play time (and on the match screen once started)
  // the sign-ups fill the list and decide 4 or 5 players; the date is today's. Only when nobody has answered can an admin pick 4 or 5 by hand.
  const last = [...db.days].reverse().find(x => x.closed && x.matches.length), lastTop = last && last.date >= addDays(tzParts().date, -7) ? playerOfNight(analyse(db.days, db.players), last.id) : null;
  const lastCard = lastTop ? `<button class="card lastnight" onclick="tab='day';selId=${last.id};go('board')"><span class="mut">${t('Last match day')} · ${esc(niceDate(last.date))}</span><span>⭐ <b>${name(lastTop.id)}</b> · ${tp('{n} matches', last.matches.length)}</span><span class="go">›</span></button>` : '';
  return `<h1 class="vh">${t('Play')}</h1>${lastCard}${calledOffCards()}${inviteCards()}<div class="dayzone ${dayTint(sel)}"><h2 class="sec zh">${t('Sign-up')}</h2>${rsvpSlides()}${sel !== date ? laterList(sel) : `<h2 class="sec zh">${date === tzParts().date ? t('Tonight') : t('Line-up')} · ${esc(niceDate(date))}</h2>${rsvps.some(x => x.day_date === date) && ins < 3 ? `<p class="mut">${t('Only {n} confirmed so far, you need at least 3.', { n: ins })}</p>` : ''}
      ${auto || !arrange ? '' : `<div class="seg pcount" style="margin:0 0 12px"><button class="${m === 3 ? 'on' : ''}" onclick="setMode(3)" ${o.length < 3 ? 'disabled' : ''}>${t('3 players')}</button><button class="${m === 4 ? 'on' : ''}" onclick="setMode(4)">${t('4 players')}</button>
        <button class="${m === 5 ? 'on' : ''}" onclick="setMode(5)" ${o.length < 5 ? 'disabled' : ''}>${t('5 players')}</button>${o.length >= 6 ? `<button class="${m === 6 ? 'on' : ''}" onclick="setMode(6)">${t('6 players')}</button>` : ''}</div>`}
      <ol>${o.slice(0, m).map((id, i) => rowOf(id, i)).join('')}</ol>
      ${!sched || minsUntilPlay(date) <= 15 ? `<div class="next"><small>${t('Match {n}', { n: 1 })}</small>
        <div class="vs"><b style="--c:var(--t1)">${pair(first.t1)}</b><span>${t('vs')}</span><b style="--c:var(--t2)">${pair(first.t2)}</b></div>
        ${first.rest ? `<div class="rs">${t('Resting:')} <b>${pair([first.rest, first.rest2].filter(Boolean))}</b></div>` : ''}${m === 6 ? `<p class="mut" style="margin:6px 0 0">${t('Six players: when you start, the pairs are balanced by rating.')}</p>` : ''}<button class="link wa" onclick="shareLineup()">💬 ${t('Share the line-up on WhatsApp')}</button></div>` : ''}
      <button class="add" onclick="addPlayer()">${t('+ Add guest player (no account)')}</button>
      ${idle.length ? `<details class="fold"><summary>${t('Guests who have not played lately')} (${idle.length})</summary><div class="chips">${idle.map(p => `<button class="chip" onclick="bringBack(${p.id})">${av(p.id, 22)} ${esc(p.name)} +</button>`).join('')}</div></details>` : ''}
      ${o.length > m ? `<details class="fold" ${benchOpen ? 'open' : ''} ontoggle="benchOpen=this.open"><summary>${t('Sitting out')} (${o.length - m})</summary><ol>${o.slice(m).map((id, k) => rowOf(id, m + k)).join('')}</ol></details>` : ''}
`}</div>
      ${date === tzParts().date ? `<div class="startbar">${open ? '' : `<p class="mut hang" role="status">🔒 ${startNote()}</p>`}
      <button class="primary" onclick="start()" ${open ? '' : 'disabled'}>${t('Start playing')}</button></div>`
      : admin ? `<button class="link" style="display:block;margin:0 auto" onclick="start()">▶ ${t('Start playing')} (${t('admin')})</button>` : ''}`;
}

const AWARD = { perfect: () => coin('check', 'green', 'sm') + ' ' + t('Perfect night'), comeback: () => coin('comeback', 'teal', 'sm') + ' ' + t('Comeback') };
function closedExtras(d, part) {
  const an = analyse(db.days, db.players), top = playerOfNight(an, d.id);
  if (!top) return '';
  if (part === 'potn') return `<div class="card potn">${av(top.id, 56)}<div><div class="mut">⭐ ${t('Player of the night')}</div><b style="font-size:var(--fs-lg)">${name(top.id)}</b>
      <div class="mut">${canSee(top.id) && !ratingHidden(top.id) ? `${top.delta >= 0 ? '+' : ''}${Math.round(top.delta)} ${t('rating')} · ` : ''}${t('{w} of {p} won', { w: top.w, p: top.p })}</div></div></div>`;
  return `${(() => { const mine = db.players.find(p => p.user === session.user.id), r = mine && (an.night.get(d.id) || new Map()).get(mine.id);
      return r ? `<p class="ptsnight">🏅 ${t('+{n} loyalty bonus tonight', { n: nightBonus(r) })}</p>` : ''; })()}
    ${db.days.find(x => x.matches.length) !== d ? (rs => rs.length ? `<p class="ptsnight newrec"><button class="link" onclick="go('records')">${coin('confetti', 'pink', 'sm')} ${t('New record')}: ${rs.map(r => `${RECS()[r.key][1]} (${pair(r.ids)})`).join(' · ')}</button></p>` : '')(shownRecords(an).filter(r => r.day === d.id && !['deciders', 'pair'].includes(r.key))) : ''}
    ${nightAwards(an, d.id).map(x => `<span class="badge">${name(x.id)}: ${AWARD[x.kind]()}</span>`).join('')}<div style="height:10px"></div>`;
}

// results waiting for me: confirm a match I watched while resting, or an admin's change that makes my team lose
function resultCards() {
  const done = doneCards.filter(c => performance.now() - c.at < DONE_MS).map(c => { const [d, m] = findMatch(c.day, c.n); if (!m) return '';
    const w = m.win === 1 ? m.t1 : m.t2, x = analyse(db.days, db.players).log.find(e => e.day === d.id && e.n === m.n), gain = x && !w.some(ratingHidden) ? Math.round(K_FACTOR * (1 - x.chance)) : 0;
    return `<div class="card rescard done" role="status" data-rcd="${c.day}-${c.n}"><span class="stamp">${svgIcon('check')}</span><b>${c.declined ? t('Change declined') : t('Confirmed: {winners} won', { winners: pair(w) })}</b>${gain && !c.declined ? `<span class="gain">+${gain}</span>` : ''}</div>`; }).join('');
  const recent = db.days.filter(d => d.date >= addDays(tzParts().date, -14)), out = [];
  for (const d of recent) for (const m of d.matches) {
    const w = m.win === 1 ? m.t1 : m.t2, l = m.win === 1 ? m.t2 : m.t1;
    if (canConfirm(d, m)) out.push(`<div class="card rescard" data-rc="${d.id}-${m.n}"><b>${lateForAdmin(d) ? t('Match {n} ({date}) is still not confirmed', { n: m.n, date: esc(niceDate(d.date)) }) : t('Please confirm match {n}', { n: m.n })}</b><span>${t('{winners} beat {losers}?', { winners: pair(w), losers: pair(l) })}</span>
      <div class="nextup"><button class="primary" onclick="confirmMatch(${d.id}, ${m.n}, true)">✓ ${t('Right')}</button><button class="add" onclick="confirmMatch(${d.id}, ${m.n}, false)">${t('The other team won')}</button></div></div>`);
    if (canAnswerFix(d, m)) out.push(`<div class="card rescard" data-rc="${d.id}-${m.n}"><b>${t('An admin wants to change match {n} ({date})', { n: m.n, date: esc(niceDate(d.date)) })}</b><span>${t('New result: {winners} beat {losers}. You would be on the losing team, so you confirm it.', { winners: pair(l), losers: pair(w) })}</span>
      <div class="nextup"><button class="primary" onclick="answerFix(${d.id}, ${m.n}, true)">✓ ${t('Confirm the change')}</button><button class="add" onclick="answerFix(${d.id}, ${m.n}, false)">${t('Decline')}</button></div></div>`);
  }
  return done + out.join('');
}
// every match of a day, in order: on the closed-day screen and under the Board's Day view
function matchList(d, where) {
  const side = (m, k) => { const ids = k === 1 ? m.t1 : m.t2, nm = m['team' + k + '_name'];
    return `${m.win === k ? '🏆 ' : ''}${nm ? `<b>${esc(nm)}</b> (${pair(ids)})` : pair(ids)}`; };
  // the rating points each match was worth: the winners got them, the losers lost as many (not shown when a winner hides their rating)
  const log = new Map(analyse(db.days, db.players).log.filter(e => e.day === d.id).map(e => [e.n, e]));
  const pts = m => { const x = log.get(m.n), w = m.win === 1 ? m.t1 : m.t2, p = x && !w.some(ratingHidden) ? Math.round(K_FACTOR * (1 - x.chance)) : 0;
    return p ? `<span class="mpts" title="${t('Rating points won: {n}', { n: p })}" aria-label="${t('Rating points won: {n}', { n: p })}">+${p}</span>` : ''; };
  return `<details class="fold" ${matchesOpen[where] ? 'open' : ''} ontoggle="matchesOpen['${where}']=this.open"><summary>${t('Matches')} (${d.matches.length})</summary><div class="card" style="padding:4px 16px">${d.matches.map(m => `<div class="mrow"><span class="r">${m.n}</span><span class="kind ${m.t1.length === 1 ? 'single' : 'double'}">${m.t1.length === 1 ? '1v1' : '2v2'}</span>
    <span style="flex:1">${side(m, 1)} <span class="mut">${t('vs')}</span> ${side(m, 2)}</span>${pts(m)}<span class="mut">${m.created_at ? new Date(m.created_at).toLocaleTimeString(LOCALE[lang], { hour: '2-digit', minute: '2-digit' }) : ''}</span>${m.fix_win != null ? `<span class="mstate">⏳ ${t('change waiting')}</span>` : m.confirmed === false ? `<span class="mstate">⏳ ${t('to confirm')}</span>` : (d.closed || d.date < tzParts().date) && isAdmin() && m.id ? `<button class="link mfix" onclick="proposeFix(${d.id}, ${m.n})" aria-label="${t('Change the winner of match {n}', { n: m.n })}">✎</button>` : ''}</div>`).join('')}</div></details>`;
}

// Play with the results waiting for me: during a match they go under it (the live match stays on top); otherwise on top,
// and two or more fold into one bar
let todoOpen = false;
const colorName = k => ({ green: t('Green'), lime: t('Lime'), lavender: t('Lavender'), orchid: t('Orchid'), oat: t('Oat'), amber: t('Amber') })[k];
function playPage() {
  const cards = resultCards(), n = (cards.match(/data-rc=/g) || []).length, d = cur();
  if (!cards) return play();
  if (d.started && !d.closed) return play() + `<h2 class="sec">${t('Waiting for you')}</h2>` + cards;
  return (n < 2 ? cards : `<details class="fold todos" ${todoOpen ? 'open' : ''} ontoggle="todoOpen=this.open"><summary>${t('{n} results to confirm', { n })}</summary>${cards}</details>`) + play();
}
function play() {
  const d = cur(), n = d.matches.length, admin = runs(d.date);
  if (!d.started) return setup(d);
  if (d.closed) {
    return `<h1>${t('Results')}</h1><p class="mut">${esc(niceDate(d.date))} · ${tp('{n} matches', n)}</p>
      ${closedExtras(d, 'potn')}
      <div class="card podcard" style="padding:4px 16px;margin-bottom:16px">${stats(d.matches).slice(0, 3).map((r, i) => `<div class="rank"><span class="r">${medal(i)}</span>${av(r.id, 32)}
        <b>${esc(r.name)}</b><span class="mut" style="margin:0">${r.w}/${r.p}</span><b>${Math.round(pct(r) * 100)}%</b></div>`).join('')}</div>
      <div class="nextup"><button class="primary" onclick="photo(${d.id})">📷 ${t('Add photos')}</button>
        <button class="add" onclick="shareCard(${d.id})">📤 ${t('Share result card')}</button></div>
      ${nightStrip(d)}
      ${closedExtras(d)}${rsvpCard()}${matchList(d, 'closed')}
      <div class="quietacts"><button class="link" onclick="newDayBtn()">${t('Start next match day')}</button>${admin ? `<button class="link" onclick="reopenDay()">${t('Reopen day')}</button>` : ''}</div>`;
  }
  const { t1, t2, rest, rest2 } = nextTeams(d), ms = d.matches.slice(d.rotFrom || 0), bo3 = series(ms.map(m => m.win)).w;
  const streak = ms.slice().reverse().findIndex(m => ![...m.t1, ...m.t2].includes(t1[0])); // games in a row the player staying on has played
  const quick = d.mode === 4 && d.quickFrom != null && n >= d.quickFrom;   // short on time: one match per pairing
  const rule = d.mode === 6 ? t('Round {r} · match {m} of 3', { r: Math.floor(ms.length / 3) % 5 + 1, m: ms.length % 3 + 1 }) : d.mode === 3 ? t('Winner stays · game {n}/3', { n: (streak < 0 ? ms.length : streak) + 1 }) : quick ? t('One match per pairing') : d.mode === 4 ? t('Best of 3: {a}–{b}', { a: bo3[0], b: bo3[1] }) : '';
  // the match after this one, for either result (they differ with "winner stays" and at the end of a best of 3)
  const peek = w => nextTeams({ ...d, matches: [...d.matches, { t1, t2, rest, win: w }] }), vs = m => `${pair(m.t1)} <span class="mut">${t('vs')}</span> ${pair(m.t2)}`;
  const [n1, n2] = [vs(peek(1)), vs(peek(2))];
  const may = canRecord(d, { t1, t2, rest, rest2 });   // the resting player records (anyone of the night when nobody rests or a guest rests)
  // the rating points at stake, from the ratings as they stand (the same sum the result will use); not for a team with a hidden rating
  const R = (a => t1.length === 1 ? a.ratingS : a.rating)(analyse(db.days, db.players)), avg = ids => ids.reduce((s, id) => s + R.get(id), 0) / ids.length;
  const e1 = 1 / (1 + 10 ** ((avg(t2) - avg(t1)) / 400)), gain = [Math.round(K_FACTOR * (1 - e1)), Math.round(K_FACTOR * e1)];
  // ...and today's record: each team as a pair so far tonight, and these two teams against each other
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x)), rec = ids => d.matches.reduce((r, m) => same(m.t1, ids) ? [r[0] + (m.win === 1), r[1] + (m.win === 2)] : same(m.t2, ids) ? [r[0] + (m.win === 2), r[1] + (m.win === 1)] : r, [0, 0]);
  const h2h = d.matches.filter(m => (same(m.t1, t1) && same(m.t2, t2)) || (same(m.t1, t2) && same(m.t2, t1))).reduce((r, m) => { r[same(m.win === 1 ? m.t1 : m.t2, t1) ? 0 : 1]++; return r; }, [0, 0]);
  const stake = k => { if (!stakesOn()) return ''; const ids = k === 1 ? t1 : t2, [w, l] = rec(ids);
    return (ids.some(ratingHidden) ? '' : `<span class="stake">${t('win +{w} · lose −{l}', { w: gain[k - 1], l: gain[2 - k] })}</span>`) + (w + l ? `<span class="stake">${ids.length > 1 ? t('together today {w}–{l}', { w, l }) : t('today {w}–{l}', { w, l })}</span>` : ''); };
  const team = k => `<button class="team" style="--c:var(--t${k})" onclick="recordWin(${k})" ${may ? '' : 'disabled'}><small>${k === 1 ? t('Team 1') : t('Team 2')}</small>${(k === 1 ? t1 : t2).map(who).join('')}${stake(k)}<span class="wbar">🏆 ${k === 1 ? t('Team 1 Wins') : t('Team 2 Wins')}</span></button>`;
  const fresh = n && Date.now() - lastRec < UNDO_MS, lw = fresh && d.matches[n - 1];   // only whoever recorded it, for 10 s
  // new teams: the pairing that just played a series (2 matches or more, e.g. a best of 3) gives way to new partners
  const pk = m => [m.t1, m.t2].map(x => [...x].sort().join('+')).sort().join(' v '), last = d.matches[n - 1];
  const run = last ? d.matches.slice().reverse().findIndex(m => pk(m) !== pk(last)) : 0, newTeams = last && (d.mode === 6 ? ms.length > 0 && ms.length % 3 === 0 : (run < 0 ? n : run) >= 2 && pk({ t1, t2 }) !== pk(last));   // six: new partners every round
  return `<h1 class="vh">${t('Play')}</h1><div class="stage">
    <div class="pchips"><span>${t1.length === 1 ? t('Singles') : t('Doubles')}</span>${rule ? `<span>${rule}</span>` : ''}<span>${t('{n} played', { n })}</span><button class="pchip" aria-pressed="${stakesOn()}" onclick="setStakes(!stakesOn());render()">± ${t('Points')}</button></div>
    <p class="num">${t('Match {n}', { n: n + 1 })}</p>
    ${newTeams ? `<div class="newteams" role="status" data-key="${d.id}:${n}"><span class="ntic" aria-hidden="true">${svgIcon('undo')}</span><span><b>${t('New teams')}</b> <span class="mut">${t('New partners from this match')}</span></span></div>` : ''}
    <div class="teams">${team(1)}${team(2)}</div>
    ${stakesOn() && h2h[0] + h2h[1] ? `<p class="mut h2h">${t('These teams today: {a}–{b}', { a: h2h[0], b: h2h[1] })}</p>` : ''}
    ${may ? '' : `<p class="mut whorec hang" role="status">🔒 ${rest2 ? t('The resting pair records this match.') : rest && player(rest).user ? t('{name} is resting and records this match.', { name: name(rest) }) : t('A player of tonight records this match.')}</p>`}
    ${rest2 ? `<div class="rests">${[rest, rest2].map(id => `<div class="rest" data-pid="${id}">${av(id, 22)} <span class="lbl">${t('Resting:')} <b>${name(id)}</b></span></div>`).join('')}</div>`
      : rest ? `<div class="rest" data-pid="${rest}">${av(rest, 22)} <span class="lbl">${t('Resting:')} <b>${name(rest)}</b></span></div>` : ''}
    <div class="noteslot">${lw ? `<div class="toast">✓ ${pair(lw.win === 1 ? lw.t1 : lw.t2)} <button class="link" onclick="lastRec=0;undo()">↶ ${t('Undo')}</button></div>` : `<div class="upnext"><b>${t('Next')}:</b> ${n1 === n2 ? n1 : `<div>${t('If team {n} wins: {m}', { n: 1, m: n1 })}</div><div>${t('If team {n} wins: {m}', { n: 2, m: n2 })}</div>`}</div>`}</div>
    <div class="pbtns"><button class="link closeday" onclick="closeDay()" ${n ? '' : 'disabled'}>🏁 ${t('Close day')}</button></div>
    <details class="fold pmore" ${moreOpen ? 'open' : ''} ontoggle="moreOpen=this.open"><summary>⋯ ${t('More')}</summary>
      <div class="actions">
        ${d.mode === 4 && d.quickFrom == null ? `<button class="link" onclick="moreOpen=false;shortNight()">⏱ ${t('Short on time? One match per pairing')}</button>` : ''}
        ${admin ? `<button class="link danger" onclick="resetDay()">${t('Reset day')}</button>` : ''}
      </div>
      <details class="fold lineup" ${lineupOpen ? 'open' : ''} ontoggle="lineupOpen=this.open"><summary>${t('Someone leaving or arriving?')}</summary>
      ${d.order.map((id, i) => i < d.mode
        ? `<div class="row">${av(id, 28)} <b>${name(id)}</b>${d.mode > 2 ? `<button class="link danger" onclick="changeLineup(${id},true)">${t('Leaves')}</button>` : ''}</div>`
        : d.mode < 6 ? `<div class="row">${av(id, 28)} <span class="mut">${name(id)}</span><button class="link" onclick="changeLineup(${id},false)">${t('Joins')}</button></div>` : '').join('')}
      <p class="mut">${t('The rotation starts again from the next match.')}</p></details></details>
  </div>`;
}

// Board: Day / Month / All time with arrows, a podium, ranked rows (record, form, rank change), a minimum of 3 games
// for Month and All time, your own row highlighted, and a mini profile on tap
// Chat: messages (yours on the right), the app's own notes in the middle, tap a message to react or delete it
const groupSeg = () => `<div class="seg" style="margin:0 0 12px">${chatOn ? `<button class="${view === 'chat' ? 'on' : ''}" onclick="go('chat')">💬 ${t('Chat')}</button>` : ''}<button class="${view === 'tips' ? 'on' : ''}" onclick="go('tips')">🎬 ${t('Videos')}</button><button class="${view === 'records' ? 'on' : ''}" onclick="go('records')">🏆 ${t('Records')}</button><button class="${view === 'members' ? 'on' : ''}" onclick="go('members')">👥 ${t('Members')}</button></div>`;
// Records: the group's records, who holds them and since when (the best night is a rating number, so hidden ratings are left out)
const RECS = () => ({ streak: [coin('flame', 'orange'), t('Longest win streak'), v => tp('{n} wins', v)], upset: [coin('bolt', 'violet'), t('Biggest upset'), v => v + '%'],
  night: [coin('trend', 'green'), t('Best night'), v => `+${v} ${t('rating')}`], wins: [coin('trophy', 'gold'), t('Most wins in one night'), v => tp('{n} wins', v)],
  deciders: [coin('snow', 'blue'), t('Most deciders won'), v => tp('{n} wins', v)], pair: [coin('handshake', 'teal'), t('Best pair'), v => v + '%'] });
const shownRecords = (an = analyse(db.days, db.players)) => records(db.days, db.players, an).filter(r => r.key !== 'night' || (canSee(r.ids[0]) && !ratingHidden(r.ids[0])));
function recordsView() {
  const rs = shownRecords(), R = RECS();
  return groupSeg() + (rs.length ? `<div class="card" style="padding:4px 16px">${rs.map(r => `<div class="hof"><span class="stk">${R[r.key][0]}</span><span class="hl"><b>${R[r.key][1]}</b><span class="mut">${pair(r.ids)}${r.key === 'upset' ? ' · ' + t('won with a {n}% chance', { n: r.value }) : r.key === 'pair' ? ' · ' + t('{record} together', { record: `${r.w}-${r.g - r.w}` }) : ''} · ${t('since {date}', { date: esc(niceDate(r.date)) })}</span></span><b class="hv">${R[r.key][2](r.value)}</b></div>`).join('')}</div>`
    : emptyState('board', t('No records yet.'), t('Play a match and the first records appear here.')));
}
function chatView() {
  const uid = session.user.id, pidOf = u => (db.players.find(p => p.user === u) || {}).id, nameOf = u => { const p = pidOf(u); return p ? name(p) : esc((members.find(x => x.id === u) || {}).username || '?'); };
  const when = m => new Date(m.created_at).toLocaleString(LOCALE[lang], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const rx = m => { const g = {}; chatRx.filter(x => x.msg_id === m.id).forEach(x => { g[x.emoji] = g[x.emoji] || []; g[x.emoji].push(x.user_id); });
    return Object.keys(g).length ? `<div class="crx">${Object.entries(g).map(([e, us]) => `<button class="${us.includes(uid) ? 'on' : ''}" onclick="event.stopPropagation();reactChat(${m.id},'${e}')">${e} ${us.length}</button>`).join('')}</div>` : ''; };
  const msg = m => m.event ? `<div class="cev">${esc(evText(m.event))} · ${when(m)}</div>`
    : `<div class="cmsg ${m.user_id === uid ? 'me' : ''}">${m.user_id !== uid && pidOf(m.user_id) ? av(pidOf(m.user_id), 30) : ''}<div class="cb" onclick="chatOpen=chatOpen===${m.id}?null:${m.id};render()">
        <small>${m.user_id === uid ? '' : nameOf(m.user_id) + ' · '}${when(m)}</small><div>${esc(m.body)}</div>${rx(m)}
        ${chatOpen === m.id ? `<div class="ctools">${['👍', '😂', '🔥', '❤️', '🏸'].map(e => `<button onclick="event.stopPropagation();reactChat(${m.id},'${e}')">${e}</button>`).join('')}${m.user_id === uid || isAdmin() ? `<button class="danger" onclick="event.stopPropagation();delChat(${m.id})" aria-label="${t('Delete this message?')}">✕</button>` : ''}</div>` : ''}</div></div>`;
  const bell = pushOn ? `<button class="link" onclick="chatPush(${!me.chat_push})">🔔 ${me.chat_push ? t('New-message notifications: on') : t('New-message notifications: off')}</button>`
    : pushOn === false ? `<button class="link" onclick="pushToggle()">🔔 ${t('Turn on notifications to hear about new messages')}</button>` : '';
  const firstNew = chat.find(m => m.body && m.id > chatMark && m.user_id !== uid);
  return `${groupSeg()}<div class="actions" style="margin:0 0 8px">${bell}</div>
    <div class="chat">${chat.length ? chat.map(m => (m === firstNew ? `<div class="cnew">${t('New messages')}</div>` : '') + msg(m)).join('') : `<p class="mut" style="text-align:center">${t('No messages yet. Say hi!')}</p>`}</div>`;
}

function board() {
  const days = db.days.filter(d => d.matches.length).sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : x.id - y.id), si = Math.max(0, days.findIndex(d => d.id === selId)), sel = days.find(d => d.id === selId) || days[days.length - 1];
  const ym = lbMonth || tzParts().date.slice(0, 7), champ = monthChamps().find(c => c.ym === ym), min = tab === 'day' ? 1 : 3;
  const prevYm = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 2, 1)).toISOString().slice(0, 7), di = sel ? days.indexOf(sel) : -1;
  // every tab is about rating points: won that night, won that month (doubles and singles apart), and the rating itself (All time)
  const an = analyse(db.days, db.players), kind = tab === 'month' ? boardKind : 'all', sign = g => (g >= 0 ? '+' : '') + Math.round(g);
  const hasSingles = monthMatches(ym).some(m => m.t1.length === 1), ms = tab === 'day' ? (sel ? sel.matches : []) : monthMatches(ym).filter(m => kind === 'all' || (kind === 'singles') === (m.t1.length === 1));
  const rows = ratingGains(tab === 'day' ? (sel ? [sel] : []) : monthDays(ym), kind, an), ranked = rows.filter(r => r.p >= min), few = rows.filter(r => r.p < min);
  const prevRank = new Map(ratingGains(tab === 'day' ? (di > 0 ? [days[di - 1]] : []) : monthDays(prevYm), kind, an).filter(r => r.p >= min).map((r, i) => [r.id, i + 1])), mine = db.players.find(p => p.user === session.user.id);
  const form = id => ms.filter(m => m.t1.includes(id) || m.t2.includes(id)).slice(-5).map(m => `<i class="${(m.win === 1 ? m.t1 : m.t2).includes(id) ? 'w' : 'l'}"></i>`).join('');
  const move = (id, i) => { const p = prevRank.get(id); return !p || p === i + 1 ? '' : p > i + 1 ? `<span class="up">▲${p - i - 1}</span>` : `<span class="down">▼${i + 1 - p}</span>`; };
  const rowOf = (r, i) => `<button class="rank brow ${mine && r.id === mine.id ? 'me' : ''}" onclick="boardOpen=boardOpen===${r.id}?null:${r.id};render()"><span class="r">${i === null ? '–' : i + 1}</span>${av(r.id, 32)}
      <span class="bn"><b>${esc(r.name)}</b>${tab === 'day' ? `<span class="form">${form(r.id)}</span>` : `<small class="mut">${tp('{n} matches', r.p)}</small>`}</span><span class="mut" style="margin:0">${r.w}–${r.p - r.w}</span><b>${sign(r.gain)}</b>${i === null ? '' : move(r.id, i)}</button>${boardOpen === r.id ? miniProfile(player(r.id)) : ''}`;
  const podium = [[0, 'var(--medal1)', 120], [1, 'var(--medal2)', 90], [2, 'var(--medal3)', 64]].map(([i, c, h]) => ranked[i] ?
    `<div class="pod" onclick="boardOpen=boardOpen===${ranked[i].id}?null:${ranked[i].id};render()"><div class="medal">${coin('medal', ['gold', 'silver', 'bronze'][i])}</div>${av(ranked[i].id)}<div class="pn">${esc(ranked[i].name)}</div>
     <div class="pw">${sign(ranked[i].gain)} · ${ranked[i].w}–${ranked[i].p - ranked[i].w}</div>
     <div class="bar" style="--c:${c};--h:${h}px">${i + 1}</div></div>` : '<div class="pod"></div>');
  const head = `<h1>${t('Leaderboard')}</h1>
    <div class="seg"><button class="${tab === 'day' ? 'on' : ''}" onclick="tab='day';render()">${t('Day')}</button>
      <button class="${tab === 'month' ? 'on' : ''}" onclick="tab='month';render()">${t('Month')}</button>
      <button class="${tab === 'all' ? 'on' : ''}" onclick="tab='all';render()">${t('All time')}</button></div>`;
  if (tab === 'all' || tab === 'rating') return head + ratingList();
  const nav = tab === 'day' ? (days.length ? `<div class="calnav"><button onclick="dayShift(-1)" aria-label="${t('Previous day')}" ${di <= 0 ? 'disabled' : ''}>‹</button><b>${esc(niceDate(sel.date))} · ${tp('{n} matches', sel.matches.length)}<br><span class="kind ${sel.matches.some(m => m.t1.length === 1) ? 'single' : 'double'}">${sel.matches.every(m => m.t1.length === 1) ? '1 vs 1 · ' + t('Singles') : sel.matches.some(m => m.t1.length === 1) ? t('Singles') + ' + ' + t('Doubles') : '2 vs 2 · ' + t('Doubles')}</span></b>
      <button onclick="dayShift(1)" aria-label="${t('Next day')}" ${di >= days.length - 1 ? 'disabled' : ''}>›</button>
      ${isAdmin() ? `<details class="more" ${dayMore ? 'open' : ''} ontoggle="dayMore=this.open"><summary aria-label="${t('More')}">⋯</summary><button class="link" onclick="dayMore=false;photo(${sel.id})">📷 ${t('Add photos')}</button><button class="link danger" onclick="deleteDay(${sel.id})">🗑 ${t("Delete this day's leaderboard")}</button></details>` : ''}</div>` : '')
    : tab === 'month' ? `<div class="calnav"><button onclick="monthShift(-1)" aria-label="${t('Previous month')}">‹</button><b>${esc(monthName(ym))}</b><button onclick="monthShift(1)" aria-label="${t('Next month')}">›</button></div>
      ${champ ? `<p class="mut" style="text-align:center">👑 ${t('Champion of {month}: {name}', { month: esc(monthName(ym)), name: name(champ.id) })}</p>` : ''}` : '';
  const kindSeg = tab === 'month' && (hasSingles || boardKind === 'singles') ? `<div class="seg mini2">${[['doubles', t('Doubles')], ['singles', t('Singles')]].map(([k, l]) => `<button class="${boardKind === k ? 'on' : ''}" onclick="boardKind='${k}';render()">${l}</button>`).join('')}</div>` : '';
  const myIdx = mine ? ranked.findIndex(r => r.id === mine.id) : -1, myRow = myIdx >= 0 ? ranked[myIdx] : null;
  return head + nav + kindSeg + `${ms.length ? `<div class="podium">${podium[1]}${podium[0]}${podium[2]}</div>
      ${ranked.length ? `<div class="card" style="padding:4px 16px">${ranked.map((r, i) => rowOf(r, i)).join('')}</div>` : ''}
      ${few.length ? `<h2 class="sgroup">${t('Not enough games (fewer than {n})', { n: min })}</h2><div class="card" style="padding:4px 16px">${few.map(r => rowOf(r, null)).join('')}</div>` : ''}
      ${myRow && myIdx > 2 ? `<div class="youbar">${t('You')}: ${myIdx + 1}. · ${sign(myRow.gain)} · ${myRow.w}–${myRow.p - myRow.w}</div>` : ''}
      ${tab === 'day' && sel ? matchList(sel, 'board') : ''}`
      : emptyState('board', t('No matches yet.'), t('Play one and the podium shows up here.'), `<button class="primary" onclick="go('play')">${t('Go to Play')}</button>`)}`;
}

function ratingList() {
  const an = analyse(db.days, db.players), hasS = db.players.some(p => an.histS.get(p.id).length), kind = hasS ? boardKind : 'doubles';
  const R = kind === 'singles' ? an.ratingS : an.rating, H = kind === 'singles' ? an.histS : an.hist, lastDay = [...an.night.keys()].pop();
  const shownR = id => R.get(id) + bonusOf(an, id);   // match rating + loyalty bonus
  const ranked = db.players.filter(p => H.get(p.id).length).sort((x, y) => shownR(y.id) - shownR(x.id));
  // the change on the last play day: the match rating, plus that night's loyalty bonus
  const lastMove = id => { const h = H.get(id), i = h.findIndex(x => x.day === lastDay); if (i < 0) return undefined; const r = (an.night.get(lastDay) || new Map()).get(id);
    return h[h.length - 1].r - (i ? h[i - 1].r : START_RATING) + (r && seasonKey(db.days.find(d => d.id === lastDay).date) === seasonKey(tzParts().date) ? nightBonus(r) : 0); };
  const kindSeg = hasS ? `<div class="seg mini2">${[['doubles', t('Doubles')], ['singles', t('Singles')]].map(([k, l]) => `<button class="${kind === k ? 'on' : ''}" onclick="boardKind='${k}';render()">${l}</button>`).join('')}</div>` : '';
  if (!ranked.length) return kindSeg + emptyState('board', t('No matches yet.'), t('Ratings start at 1000 and move with every result.'), `<button class="primary" onclick="go('play')">${t('Go to Play')}</button>`);
  const shown = ranked.filter(p => canSee(p.id) && !ratingHidden(p.id)), hidden = ranked.filter(p => !canSee(p.id) && !ratingHidden(p.id)), relaxed = ranked.filter(p => ratingHidden(p.id));
  const pod = [[0, 'var(--medal1)', 120], [1, 'var(--medal2)', 90], [2, 'var(--medal3)', 64]].map(([i, c, h]) => shown[i] ? `<div class="pod" onclick="openStats(${shown[i].id})"><div class="medal">${coin('medal', ['gold', 'silver', 'bronze'][i])}</div>${av(shown[i].id)}<div class="pn">${esc(shown[i].name)}</div>
    <div class="pw">${Math.round(shownR(shown[i].id))}</div><div class="bar" style="--c:${c};--h:${h}px">${i + 1}</div></div>` : '<div class="pod"></div>');
  return kindSeg + `<div class="podium">${pod[1]}${pod[0]}${pod[2]}</div><p class="mut">${t('Everyone starts at 1000. Beat a stronger team and you gain more.')}</p><div class="card" style="padding:4px 16px">${shown.map((p, i) => {
    const dl = lastMove(p.id);
    return `<div class="rank tap" role="button" tabindex="0" onclick="openStats(${p.id})" onkeydown="if(event.key==='Enter')openStats(${p.id})"><span class="r">${i + 1}</span>${av(p.id, 32)}<b>${esc(p.name)}${sharing(p.id) ? '' : ' 🔒'}</b>
      <span class="mut" style="margin:0">${dl === undefined ? '' : (dl >= 0 ? '▲' : '▼') + Math.abs(Math.round(dl))}</span><b>${Math.round(shownR(p.id))}</b></div>`; }).join('')}
    ${hidden.map(p => `<div class="rank" style="opacity:.6"><span class="r">–</span>${av(p.id, 32)}<b>${esc(p.name)}</b><span class="mut" style="margin:0">🔒 ${t('private')}</span><span></span></div>`).join('')}
    ${relaxed.map(p => `<div class="rank" style="opacity:.6"><span class="r">–</span>${av(p.id, 32)}<b>${esc(p.name)}</b><span class="mut" style="margin:0">🙈 ${t('just playing')}</span><span></span></div>`).join('')}</div>
    <details class="fold" ${matchesOpen.howrating ? 'open' : ''} ontoggle="matchesOpen.howrating=this.open"><summary>${t('How the rating works')}</summary><div class="card"><ul class="howpts">
      <li><b>±</b> ${t('Win or lose matches: beat stronger players and you gain more')}</li><li><b>+${LOYALTY.night}</b> ${t('loyalty bonus for every night you play')}</li>
      <li><b>+${LOYALTY.match}</b> ${t('for each match, at most {n} a night', { n: LOYALTY.maxMatches })}</li><li><b>+${LOYALTY.challenge}</b> ${t('for each weekly challenge you complete')}</li></ul>
      <p class="mut" style="margin:8px 0 0">${t('The loyalty bonus starts again each season. The top 3 get the Loyal player badge.')}</p>
      <button class="add" style="margin:12px 0 0" onclick="shareRules()">📤 ${t('Share the rules')}</button></div></details>`;
}

// a player's badges (text with an icon), on Stats and on their card
function badgesOf(an, id) {
  const b = an.badges.get(id), me_ = stats(db.days.flatMap(d => d.matches)).find(r => r.id === id) || { p: 0 };
  const crowns = monthChamps().filter(c => c.id === id).length;
  return [crowns && `${coin('crown', 'gold', 'sm')} ${t('Champion of the month')} ×${crowns}`, b.potn && `${coin('star', 'gold', 'sm')} ${t('Player of the night')} ×${b.potn}`, b.perfect && `${coin('check', 'green', 'sm')} ${t('Perfect night')} ×${b.perfect}`, b.fire && `${coin('flame', 'orange', 'sm')} ${t('5 in a row')} ×${b.fire}`,
    b.comeback && `${coin('comeback', 'teal', 'sm')} ${t('Comeback')} ×${b.comeback}`, b.improved && `${coin('trend', 'green', 'sm')} ${t('Most improved')}`,
    // showing up counts too
    b.nightsRun >= 5 && `${coin('nights', 'green', 'sm')} ${t('{n} nights in a row', { n: b.nightsRun })}`, me_.p >= 50 && `${coin('medal', 'bronze', 'sm')} ${t('{n} matches played', { n: [250, 100, 50].find(x => me_.p >= x) })}`,
    b.everyone && `${coin('handshake', 'teal', 'sm')} ${t('Played with everyone')}`, b.everyMonth && `${coin('calendar', 'blue', 'sm')} ${t('Never missed a month')}`, earlyBird(id) && `${coin('sunrise', 'orange', 'sm')} ${t('Early bird')} ×${earlyBird(id)}`, loyal(id) && `${coin('heart', 'pink', 'sm')} ${t('Loyal player')} ×${loyal(id)}`, challengeWins(db.days, db.players).get(id) && `${coin('target', 'violet', 'sm')} ${t('Weekly challenges')} ×${challengeWins(db.days, db.players).get(id)}`].filter(Boolean);
}
function statsView() {
  const an = analyse(db.days, db.players), mine = db.players.find(p => p.user === session.user.id), played = db.players.filter(p => (an.hist.get(p.id).length || an.histS.get(p.id).length) && canSee(p.id));
  if (!played.length) return `<h1>${t('Stats')}</h1>` + emptyState('stats', t('No matches yet.'), t('Stats appear after the first match.'), `<button class="primary" onclick="go('play')">${t('Go to Play')}</button>`);
  const fresh = mine && !played.some(p => p.id === mine.id) && !mine.removed;   // my account has no matches yet
  const youBtn = fresh ? `<button aria-pressed="${!played.some(p => p.id === statsId)}" onclick="statsId=${mine.id};render()">${av(mine.id, 42)}<span>${t('You')}</span></button>` : '';
  if (fresh && !played.some(p => p.id === statsId)) return `<h1>${t('Stats')}</h1><div class="pchoose" role="group" aria-label="${t('Player')}">${youBtn}${played.map(p => `<button aria-pressed="false" onclick="statsId=${p.id};render()">${av(p.id, 42)}<span>${esc(p.name)}</span></button>`).join('')}</div>`
    + emptyState('stats', t('Your card unlocks after your first match.'), t('Play a match and your rating, badges and season album start here.'), `<button class="primary" onclick="go('play')">${t('Go to Play')}</button>`) + challengeCard();
  const id = played.some(p => p.id === statsId) ? statsId : mine && played.some(p => p.id === mine.id) ? mine.id : played[0].id;
  // the deck is everyone (tap the middle card to flip it: that player's details are on the back); below it is always you
  const me_ = mine && played.some(p => p.id === mine.id) ? mine.id : null, rm = recapDefault();
  return `<h1>${t('Stats')}</h1>
    <div class="pchoose" role="group" aria-label="${t('Player')}">${youBtn}${played.map(p => `<button aria-pressed="${p.id === id}" onclick="flipOn=false;statsId=${p.id};render()">${av(p.id, 42)}<span>${esc(p.name)}${sharing(p.id) ? '' : ' 🔒'}</span></button>`).join('')}</div>
    ${cardDeck(an, played, id)}
    ${me_ ? mySeason(an, me_) : `<h2 class="sec">${t('My season')}</h2><p class="mut">${t('Your card unlocks after your first match.')}</p>`}
    ${me_ ? challengeCard() : ''}${rm ? `<button class="add recapbtn" onclick="openRecap()">🎁 ${t('{month} recap', { month: monthLabel(rm) })}</button>` : ''}`;
}
// below the deck: your own season, which stays put while you swipe (partners, rivals and the collection are private anyway)
function mySeason(an, id) {
  const rel = relations(db.days, id), rate = x => Math.round(100 * x.w / x.g), byRate = (m, min) => [...m].filter(([pid, x]) => x.g >= min && canSee(pid)).sort((p, q) => rate(q[1]) - rate(p[1]) || q[1].g - p[1].g);
  const mates = byRate(rel.mate, 1), foes = byRate(rel.foe, 2), pair_ = bestPair(db.days, 3, ids => ids.every(canSee));
  const nemesis = foes.length ? foes[foes.length - 1] : null, victim = foes.length ? foes[0] : null, line = ([pid, x]) => `${av(pid, 24)} ${name(pid)} <span class="mut">${x.w}-${x.g - x.w} · ${rate(x)}%</span>`;
  const none = `<span class="mut">${t('none yet')}</span>`, sseg = ['partners', 'rivals', 'collection'].includes(statsSeg) ? statsSeg : 'partners';
  return `<section class="myseason"><h2 class="sec mys">${t('My season')}</h2>${ratingHidden(id) ? '' : loyaltyHtml(an, id)}
    <div class="seg stseg">${[['partners', t('Partners')], ['rivals', t('Rivals')], ['collection', t('Collection')]].map(([k, l]) => `<button class="${sseg === k ? 'on' : ''}" onclick="statsSeg='${k}';render()">${l}</button>`).join('')}</div>
    ${sseg === 'partners' ? `<div class="card" style="padding:4px 16px">${mates.map(x => `<div class="member"><span>${line(x)}</span></div>`).join('') || `<p class="mut">${t('No partners yet.')}</p>`}</div>
    <h2 class="sec">${t('Best pair in the group')}</h2><div class="card">${pair_ ? `${pair_.ids.map(x => av(x, 24)).join('')} ${pair(pair_.ids)} <span class="mut">${t('{record} together', { record: `${pair_.w}-${pair_.g - pair_.w}` })}</span>` : `<span class="mut">${t('needs 3 games together')}</span>`}</div>` : ''}
    ${sseg === 'rivals' ? `<div class="card" style="padding:4px 16px">
      <div class="member"><span>😈 ${t('Nemesis')}</span><span>${nemesis && rate(nemesis[1]) < 50 ? line(nemesis) : none}</span></div>
      <div class="member"><span>🎯 ${t('Favourite victim')}</span><span>${victim && rate(victim[1]) > 50 ? line(victim) : none}</span></div></div>
    <h2 class="sec">${t('Head-to-head')}</h2><div class="card" style="padding:4px 16px">${[...rel.foe].filter(([pid]) => canSee(pid)).sort((p, q) => q[1].g - p[1].g).map(x => `<div class="member"><span>${line(x)}</span></div>`).join('') || `<p class="mut">${t('No opponents yet.')}</p>`}</div>` : ''}
    ${sseg === 'collection' ? collectionHtml(id, db.players.filter(p => (an.hist.get(p.id).length || an.histS.get(p.id).length) && canSee(p.id))) : ''}</section>`;
}
// the back of the middle card: that player's rating over time, badges and records, as on the back of a sports card
function cardBack(an, id) {
  const hid = ratingHidden(id), L = loyaltyOf(an, id), recs = shownRecords(an).filter(r => r.ids.includes(id)), b = badgesOf(an, id), sp = cardSpec(id, an);
  return `<div class="bh"><b>${esc(player(id).name)}</b><span class="mut">${esc(sp.titleWord)} · ${esc(sp.edition)}</span></div>
    ${hid ? `<p class="mut">🙈 ${t('just playing')}</p>` : `<div class="br"><b>${Math.round(ratingOf(an, id))}</b><span class="mut">${Math.round(matchRatingOf(an, id))} ${t('match rating')} + ${L.bonus} ${t('loyalty bonus')}</span></div>
      <div class="bchart">${ratingChart(chartOf(an, id), 280, 80, t('Rating over time')) || `<span class="mut">${t('Play a few more matches to see the chart.')}</span>`}</div>`}
    <div class="bsec">${t('Badges')}</div><div class="bbad">${b.map(x => `<span class="badge">${x}</span>`).join('') || `<span class="mut">${t('None yet. They come for wins, streaks and simply showing up.')}</span>`}</div>
    ${recs.length ? `<div class="bsec">${t('Records')}</div>${recs.map(r => `<div class="brec">${RECS()[r.key][0]} ${RECS()[r.key][1]} · <b>${RECS()[r.key][2](r.value)}</b></div>`).join('')}` : ''}
    ${sharing(id) ? '' : `<p class="mut hang">🔒 ${t('{name} keeps these stats private. You can see them because you are an admin or it is you.', { name: esc(player(id).name) })}</p>`}`;
}


// player card: the same facts for the screen and for the shared picture (drawPlayerCard in fx.js)
const TITLES = () => ({ clutch: [['snow', 'blue'], t('Clutch'), t('wins the deciding games')], giant: [['bolt', 'violet'], t('Giant slayer'), t('beats the favourites')], glue: [['handshake', 'teal'], t('Glue'), t('partners win more with them')],
  comeback: [['comeback', 'teal'], t('Comeback kid'), t('never gives up on a night')], ironman: [['battery', 'green'], t('Ironman'), t('hardly ever misses a night')], rollercoaster: [['wave', 'pink'], t('Rollercoaster'), t('win, lose, win, lose…')],
  machine: [['robot', 'teal'], t('The Machine'), t('wins 7 out of 10')], hotstreak: [['flame', 'orange'], t('Hot streak'), t('won 8 or more in a row')], onrise: [['trend', 'green'], t('On the rise'), t('climbing fastest lately')],
  lonewolf: [['user', 'slate'], t('Lone wolf'), t('loves a 1 vs 1')], teamplayer: [['team', 'blue'], t('Team player'), t('has partnered everyone')], workhorse: [['horse', 'bronze'], t('Workhorse'), t('plays the most games a night')],
  rookie: [['plant', 'green'], t('Rookie'), t('just getting started')], allround: [['scales', 'slate'], t('All-rounder'), t('a bit of everything')] });
// season album (stickers) and card collection (players you have beaten or won with), under Stats → Collection
const STICKERS = () => ({ nights5: [['nights', 'green'], t('Play 5 nights')], matches20: [['sneaker', 'blue'], t('Play 20 matches')], partners5: [['handshake', 'teal'], t('Win with 5 different partners')],
  beat5: [['target', 'violet'], t('Beat 5 different opponents')], streak3: [['flame', 'orange'], t('Win 3 in a row')], decider: [['snow', 'blue'], t('Win a deciding game')], singles: [['user', 'slate'], t('Win a singles match')],
  perfect: [['check', 'green'], t('Win every match of a night')], challenge: [['star', 'gold'], t('Complete a weekly challenge')] });
// the rating line under the player picker opens this player's loyalty bonus, worked out step by step
function loyaltyHtml(an, id) {
  const L = loyaltyOf(an, id), row = (l, calc, v) => `<div class="member"><span>${l}${calc ? `<br><small class="mut">${calc}</small>` : ''}</span><b>${v}</b></div>`;
  return `<details class="fold rbreak" ${loyaltyOpen ? 'open' : ''} ontoggle="loyaltyOpen=this.open"><summary><span>+${L.bonus} ${t('loyalty bonus')} · ${t('how the rating adds up')}</span></summary>
    <div class="card" style="padding:4px 16px"><p class="mut" style="margin:10px 0 4px">${t('Loyalty bonus for {season}. It starts again each season; winning or losing makes no difference.', { season: esc(seasonLabel(seasonKey(tzParts().date))) })}</p>
      ${row(t('Nights played'), `${L.nights} × ${LOYALTY.night}`, '+' + L.nights * LOYALTY.night)}
      ${row(t('Matches played'), t('+{n} per match, at most {m} a night', { n: LOYALTY.match, m: LOYALTY.maxMatches }), '+' + L.matches)}
      ${row(t('Weekly challenges'), `${L.challenges} × ${LOYALTY.challenge}`, '+' + L.challenges * LOYALTY.challenge)}
      ${row(`<b>${t('Loyalty bonus')}</b>`, '', '+' + L.bonus)}
      ${row(t('Match rating'), t('starts at 1000, moves with every win and loss'), Math.round(matchRatingOf(an, id)))}
      ${row(`<b>${t('Rating')}</b>`, '', Math.round(ratingOf(an, id)))}</div></details>`;
}
// the top of Stats: everyone's card as a deck to swipe through (like the match-day slides); the one in the middle is the player shown below
function cardDeck(an, played, id) {
  const k = played.findIndex(p => p.id === id), lastDay = [...db.days].reverse().find(d => (an.night.get(d.id) || new Map()).has(id)), r = lastDay && an.night.get(lastDay.id).get(id);
  const g = r && !ratingHidden(id) ? Math.round(r.delta + (seasonKey(lastDay.date) === seasonKey(tzParts().date) ? nightBonus(r) : 0)) : 0;
  return `<div class="cdeck" onscroll="onDeck(this)">${played.map((p, i) => `<div class="cslide ${i === k ? 'on' : ''}" onclick="if(${i}!==deckIdx())deckTo(${i});else flipCard(this)">
      <div class="flip ${i === k && flipOn ? 'on' : ''}"><div class="face">${playerCardHtml(cardSpec(p.id, an))}</div><div class="face cback" role="note">${i === k ? cardBack(an, p.id) : ''}</div></div></div>`).join('')}</div>
    ${played.length > 1 ? `<div class="dots">${played.map((_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('')}</div>` : ''}
    <p class="mut flipnote">${t('Tap the card to flip it')}</p>
    <div class="cbar">${g ? `<span class="${g > 0 ? 'up' : 'down'}">${g > 0 ? '▲' : '▼'}${Math.abs(g)} ${t('last night')}</span>` : '<span></span>'}<button class="link" onclick="sharePlayerCard(${id})">📤 ${t('Share card')}</button></div>`;
}
// the chart shows the rating people see; it ends on today's number (a new season starts the bonus again)
const chartOf = (an, id) => { const s = shownHistory(db.days, db.players, id, an), now = ratingOf(an, id); return s.length && Math.round(s[s.length - 1]) !== Math.round(now) ? [...s, now] : s; };
function collectionHtml(id, played) {
  const season = seasonKey(tzParts().date), st = album(db.days, db.players, season, id), S = STICKERS(), done = st.filter(x => x.done).length;
  const got = collection(db.days.filter(d => seasonKey(d.date) === season), id), others = played.filter(p => p.id !== id && !p.removed);
  return `<h2 class="sec">${t('Season album')} · ${esc(seasonLabel(season))}</h2>
    <p class="mut">${done === st.length ? '🏆 ' + t('Album complete: this season your card has a gold edge!') : t('{n} of {m} stickers. Fill the album for a gold-edge card this season.', { n: done, m: st.length })}</p>
    <div class="album">${st.map(x => `<div class="stk ${x.done ? 'done' : ''}" ${x.done ? `data-earn="stk ${season} ${x.k}"` : ''}><span class="si">${coin(S[x.k][0][0], x.done ? S[x.k][0][1] : 'slate', x.done ? '' : 'off')}</span><span>${S[x.k][1]}</span><small>${x.done ? '✓' : `${x.have}/${x.need}`}</small></div>`).join('')}</div>
    <h2 class="sec">${t('Card collection')} · ${others.filter(p => got.has(p.id)).length}/${others.length}</h2>
    <p class="mut">${t('Collect a card by beating that player or winning together this season.')}</p>
    <div class="cards">${others.map(p => { const g = got.get(p.id);
      return `<div class="ccard ${g ? 'got' : ''}" ${g ? `data-earn="card ${season} ${p.id}"` : ''}>${av(p.id, 44)}<b>${esc(p.name)}</b><small class="mut">${g ? (g.how === 'beat' ? t('beaten') : t('won together')) : '🔒'}</small></div>`; }).join('')}</div>`;
}
function cardSpec(id, an = analyse(db.days, db.players)) {
  const c = playerCard(db.days, db.players, id, an), s = seasonOf(tzParts().date), [te, tn, td] = TITLES()[c.title], hid = ratingHidden(id);
  const seasonName = { winter: t('Winter {y}', s), spring: t('Spring {y}', s), summer: t('Summer {y}', s), autumn: t('Autumn {y}', s) }[s.k];
  const full = album(db.days, db.players, seasonKey(tzParts().date), id).every(x => x.done), tier = full ? 'gold' : c.tier;
  return { id, tier, edition: full ? t('Album edition') : { gold: t('Gold edition'), silver: t('Silver edition'), bronze: t('Bronze edition') }[c.tier], group: dayName(sched ? sched.dow : 4).slice(0, 3).toUpperCase(),
    rating: hid ? '🙈' : String(Math.round(ratingOf(an, id))), ratingLabel: hid ? t('just playing') : `${t('Rating')} · ${an.main(id) === 'singles' ? t('Singles') : t('Doubles')}`, name: player(id).name, titleIcon: te[0], titleColor: COINC[te[1]], titleWord: tn, titleLine: td,
    stats: [[Math.round(100 * c.rate) + '%', t('win rate')], [c.bestRun, t('best run')], [c.matches, t('matches')], [c.nights, t('nights')], [c.deciders.p ? `${c.deciders.w}/${c.deciders.p}` : '–', t('deciders')]].map(([x, l]) => [String(x), l]),
    partner: c.partner ? `${t('best partner')}: ${player(c.partner).name}${c.partnerGames >= 3 ? ` · ${Math.round(100 * c.partnerRate)}%` : ''}` : '',
    season: [seasonName.replace(s.y, '').trim(), s.y], footer: `🏸 ${t('Badminton Thursdays')} · ${seasonName}` };
}
// the card is drawn once as a picture (drawPlayerCard in fx.js) and the same picture is shown here and shared;
// it is kept per player until something on it changes
let cardCache = {};
const playerCardHtml = c => `<div class="pcslot" data-id="${c.id}" data-key="${esc(JSON.stringify(c))}"><img class="pcimg" alt="${esc(`${c.name}: ${c.titleWord} · ${c.stats.map(([x, l]) => `${l} ${x}`).join(', ')}${c.partner ? ' · ' + c.partner : ''}`)}" ${cardCache[JSON.stringify(c)] ? `src="${cardCache[JSON.stringify(c)]}"` : ''}></div>`;
async function fillCards() {
  const all = [...document.querySelectorAll('.pcslot')], on = Math.max(0, all.findIndex(x => x.closest('.cslide.on')));
  for (const el of all.map((x, i) => [x, Math.abs(i - on)]).sort((a, b) => a[1] - b[1]).map(x => x[0])) {   // the card in the middle first, then its neighbours
    const key = el.dataset.key, img = el.querySelector('img'); if (cardCache[key]) { img.src = cardCache[key]; continue; }
    const c = JSON.parse(key), blob = await drawPlayerCard({ ...c, ...(await cardArt(c.id)) });
    cardCache[key] = URL.createObjectURL(blob);
    if (img.isConnected) { img.onload = () => img.animate && img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE }); img.src = cardCache[key]; }   // the first draw fades in over the placeholder
  }
}

// this week's mini-challenge: the goal, how far you are, and who has done it
function challengeCard() {
  const c = challenge(db.days, db.players, mondayOf(tzParts().date)), mine = db.players.find(p => p.user === session.user.id), my = mine && c.of.get(mine.id);
  const done = [...c.of].filter(([, x]) => x.done).map(([id]) => name(id));
  const goal = { newpartner: t('Win a match with a partner you have not won with in the last 30 days.'), partners3: t('Play with 3 different partners.'), streak2: t('Win 2 matches in a row.'),
    upset: t('Beat a team that was expected to win.'), six: t('Play 6 matches this week.'), bounce: t('Lose a match, then win the very next one.'), opponents4: t('Play against 4 different opponents.') }[c.kind];
  return `<div class="card chal"><div class="mut">🎯 ${t('Challenge of the week')}</div><b>${goal}</b>
    <div class="chalme">${my ? (my.done ? '✅ ' + t('Done! It counts for your badge.') : `${t('You')}: ${my.have} / ${c.need}`) : t('Play this week to take part.')}</div>
    ${done.length ? `<div class="mut">🏅 ${done.join(', ')}</div>` : ''}</div>`;
}

// a player's mini profile (Members and Board): rating, record, together/against you; respects "share my stats"
function miniProfile(p) {
  const an = analyse(db.days, db.players), mine = db.players.find(x => x.user === session.user.id), rel = mine ? relations(db.days, mine.id) : null;
  const lp = (db.days.filter(d => d.matches.some(m => m.t1.includes(p.id) || m.t2.includes(p.id))).pop() || {}).date || '';
  const ms = stats(db.days.flatMap(d => d.matches)).find(r => r.id === p.id), seen = canSee(p.id), wl = x => x ? `${x.w}-${x.g - x.w}` : '–';
  return `<div class="spanel">${seen && ms ? `<div class="tiles"><div class="tile"><b>${ratingHidden(p.id) ? '🙈' : Math.round(ratingOf(an, p.id))}</b>${t('Rating')}</div><div class="tile"><b>${ms.p}</b>${t('matches')}</div><div class="tile"><b>${Math.round(100 * pct(ms))}%</b>${t('win rate')}</div></div>
    <p class="mut" style="margin:8px 0 0">${t('Last played')}: ${lp ? esc(niceDate(lp)) : '–'}${rel && mine.id !== p.id ? ` · ${t('Together')}: ${wl(rel.mate.get(p.id))} · ${t('Against')}: ${wl(rel.foe.get(p.id))}` : ''}</p>
    <button class="add" style="margin:10px 0 0" onclick="statsId=${p.id};go('stats')">📊 ${t('View full stats')}</button>`
    : `<p class="mut" style="margin:0">${seen ? t('No matches yet.') : '🔒 ' + t('{name} keeps these stats private.', { name: esc(p.name) })}</p>`}</div>`;
}

// Members: everyone once (player + account), who is coming next, filters and sorting, and a mini profile on tap
function membersView() {
  const date = nextPlayDate(), an = analyse(db.days, db.players);
  const lastPlayed = id => (db.days.filter(d => d.matches.some(m => m.t1.includes(id) || m.t2.includes(id))).pop() || {}).date || '';
  const acct = p => members.find(m => m.id === p.user), ans = id => answerOf(id, date), icon = id => ({ in: '✅', out: '❌' }[ans(id)] || '⏳');
  let ps = db.players.filter(p => !p.removed).filter(p => memFilter === 'acct' ? p.user : memFilter === 'guest' ? !p.user : true);
  ps = ps.sort(memSort === 'rating' ? (a, b) => (canSee(b.id) && !ratingHidden(b.id) ? ratingOf(an, b.id) : 0) - (canSee(a.id) && !ratingHidden(a.id) ? ratingOf(an, a.id) : 0)
    : memSort === 'last' ? (a, b) => lastPlayed(b.id).localeCompare(lastPlayed(a.id)) : (a, b) => a.name.localeCompare(b.name));
  const all = db.players.filter(p => !p.removed), cnt = k => all.filter(p => (ans(p.id) || 'none') === k).length;
  const detail = miniProfile;
  return `${groupSeg()}
    <div class="card astatus one"><span>👥 ${all.length} ${t('players')} · ${members.length} ${t('accounts')}</span><span>📅 ${esc(niceDate(date))}</span>
      <span>✅ ${cnt('in')} ${t('in')} · ❌ ${cnt('out')} ${t('out')} · ⏳ ${cnt('none')} ${t('no answer')}</span></div>
    <div class="chips" style="margin:8px 0">${[['all', t('All')], ['acct', t('With account')], ['guest', t('Guests')]].map(([k, l]) => `<button class="chip ${memFilter === k ? 'in' : ''}" onclick="memFilter='${k}';render()">${l}</button>`).join('')}
      <select class="sortsel" onchange="memSort=this.value;render()" aria-label="${t('Sort')}">${[['name', t('Name')], ['rating', t('Rating')], ['last', t('Last played')]].map(([k, l]) => `<option value="${k}" ${memSort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="card slist">${ps.map(p => { const a = acct(p);
      return `<button class="srow mrow2" onclick="memOpen=memOpen===${p.id}?null:${p.id};render()" aria-expanded="${memOpen === p.id}"><span style="display:flex;align-items:center;gap:10px;min-width:0">${av(p.id, 36)}
        <span style="min-width:0"><b>${esc(p.name)}</b>${a && a.is_admin ? ` <span class="adm-badge">${t('admin')}</span>` : ''}<br><small class="mut">${a ? '@' + esc(a.username) : `<span class="tag">${t('no account')}</span>`}</small></span></span>
        <span>${icon(p.id)}</span></button>${memOpen === p.id ? detail(p) : ''}`; }).join('') || `<p class="mut">${t('Nobody here.')}</p>`}</div>
    <button class="add" onclick="waShare(t('Join our badminton app: {link} Create an account and pick your name from the list so your results follow you.', { link: appLink() }))">💬 ${t('Invite to the app')}</button>`;
}

// every admin tool on one page (opened from the top bar)
// Admin tools: a status card, then a grouped list. Big sections (players, accounts, usage, log) open as their own page,
// small settings (schedule, times, background, icons) open as a panel under their row.
// admins hand a match day to a member who plays (when they do not): for that day only, like an admin for that night
const hostName = h => esc((db.players.find(p => p.user === h.user_id) || members.find(m => m.id === h.user_id) || { name: '?' }).name || (members.find(m => m.id === h.user_id) || {}).username || '?');
function hostPanel() {
  const nights = id => db.days.filter(d => d.order.includes(id) && d.matches.length).length;   // the regulars first
  const who = db.players.filter(p => p.user && !p.removed && p.user !== session.user.id && !(members.find(m => m.id === p.user) || {}).is_admin).sort((a, b) => nights(b.id) - nights(a.id) || a.name.localeCompare(b.name));
  return `<p class="mut" style="margin:0 0 8px">${t('Not playing? Hand one member the running of that match day: they start and arrange it, record, undo and confirm matches, manage the sign-up and can move or cancel it. Only on that day.')}</p>
    ${upcomingPlayDates(4).map(d => { const h = dayHosts.find(x => x.day_date === d);
      return `<label class="field">${esc(niceDate(d))}<select onchange="setHost('${d}', this.value)"><option value="">${t('Nobody (an admin runs it)')}</option>${who.map(p => `<option value="${p.user}" ${h && h.user_id === p.user ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`; }).join('')}`;
}
function adminView() {
  const d = cur(), o = d.order, own = id => db.players.find(p => p.user === id), back = `<div class="top"><button class="link" onclick="adminPage='';render()">← ${t('Admin tools')}</button></div>`;
  if (adminPage === 'players') return back + `<h1>${t('Players')}</h1><div class="card" style="padding:4px 16px">${db.players.filter(p => !p.removed).map(p => `<div class="member"><span>${av(p.id, 28)} ${esc(p.name)} ${p.user ? '' : `<span class="tag">${t('no account')}</span>`}</span>
      ${d.started || !o.includes(p.id) ? '' : `<button class="link danger" onclick="removePlayer(${p.id})" aria-label="${t('Remove {name}', { name: esc(p.name) })}">✕</button>`}</div>`).join('')}
      <button class="add" style="margin:8px 0" onclick="addPlayers()">+ ${t('Add players without an account')}</button></div>
    <h2 class="sgroup">🔗 ${t('Merge two players')}</h2><form class="card" onsubmit="mergePlayers(event)">
      <p class="mut" style="margin:0 0 8px">${t('The same person twice, for example a new account instead of the old player? Keep the player with the old results; the other one\'s matches, answers and account move to it.')}</p>
      ${['keep', 'dup'].map(k => `<label class="field">${k === 'keep' ? t('Keep (the old results)') : t('Merge into it and remove')}<select name="${k}" required><option value="">—</option>${[...db.players].sort((a, b) => a.name.localeCompare(b.name)).map(p => {
        const acc = members.find(m => m.id === p.user), n = db.days.reduce((x, d) => x + d.matches.filter(m => m.t1.includes(p.id) || m.t2.includes(p.id)).length, 0);
        return `<option value="${p.id}">${esc(p.name)}${acc ? ' · @' + esc(acc.username) : ''} · ${tp('{n} matches', n)}${p.removed ? ' · ' + t('removed') : ''}</option>`; }).join('')}</select></label>`).join('')}
      <p class="msg" role="alert"></p><button class="primary" type="submit">🔗 ${t('Merge')}</button></form>`;
  if (adminPage === 'accounts') return back + `<h1>${t('Accounts ({n})', { n: members.length })}</h1>
    <div class="card" style="padding:4px 16px">${members.map(a => `<div class="member"><span>${own(a.id) ? av(own(a.id).id, 28) + ' ' : ''}${esc(a.username)}${a.is_admin ? ` · <b>${t('admin')}</b>` : ''}</span>
      ${a.id !== me.id ? `<span><button class="link" onclick="toggleAdmin('${a.id}',${!a.is_admin})">${a.is_admin ? t('Remove admin') : t('Make admin')}</button>
        <button class="link danger" onclick="removeAccount('${a.id}','${esc(a.username)}')" aria-label="${t('Remove account {name}', { name: esc(a.username) })}">✕</button></span>` : ''}</div>`).join('')}</div>`;
  if (adminPage === 'usage') return back + usageCard();
  if (adminPage === 'log') return back + logCard();
  const row = (k, icon, label, value, page) => `<button class="srow" data-adm="${k}" onclick="${page ? `adminPage='${k}'` : `admPanel=admPanel==='${k}'?'':'${k}'`};render()"><span>${icon} ${label}</span><span class="mut">${value} ${!page && admPanel === k ? '▾' : '›'}</span></button>`;
  const panel = (k, html) => admPanel === k ? `<div class="spanel">${html}</div>` : '';
  const zones = ['Europe/Berlin', 'Europe/Bucharest', 'Europe/Zagreb', 'Europe/Stockholm', 'Europe/London', 'Europe/Paris', 'Europe/Rome', 'Europe/Madrid'];
  const week = new Set(usage.filter(r => r.day > addDays(tzParts().date, -7)).map(r => r.user_id)).size, last = adminLog[0];
  const pm = sched ? playMins() : 0, times = sched ? `${t('Start')} ${hhmm(pm - sched.opens_minutes)} · ${t('answers')} ${hhmm(pm - sched.rsvp_until_minutes)}` : '';
  return `<div class="top"><button class="link" onclick="go(prevView)">← ${t('Back')}</button></div><h1>${t('Admin tools')}</h1>
    <div class="card astatus"><span>👥 ${db.players.filter(p => !p.removed).length} ${t('players')}</span><span>🔑 ${members.length} ${t('accounts')}</span><span>📊 ${week} ${t('active, 7 days')}</span>
      <span>${dbBehind ? `⚠ ${t('Database needs updates')}` : `✅ ${t('Database up to date')}`}</span></div>
    <h2 class="sgroup">${t('People')}</h2><div class="card slist">
      ${row('players', '👥', t('Players'), db.players.filter(p => !p.removed).length, true)}${row('accounts', '🔑', t('Accounts'), members.length, true)}</div>
    <h2 class="sgroup">${t('Games and schedule')}</h2><div class="card slist">
      ${row('host', '🔑', t('Stand-in host'), (h => h ? `${esc(niceDate(h.day_date))} · ${hostName(h)}` : '—')(dayHosts.filter(h => h.day_date >= tzParts().date).sort((a, b) => a.day_date < b.day_date ? -1 : 1)[0]))}${panel('host', hostPanel())}
      ${sched ? row('schedule', '🗓', t('Play schedule'), `${esc(dayName(sched.dow))} ${hhmm(pm)}`) + panel('schedule', `<form onsubmit="saveSchedule(event)">
        <label class="field">${t('Play day')}<select name="dow">${[1, 2, 3, 4, 5, 6, 0].map(x => `<option value="${x}" ${x === sched.dow ? 'selected' : ''}>${dayName(x)}</option>`).join('')}</select></label>
        <label class="field">${t('Play time')}${timeSel('time', pm)}</label>
        <label class="field">${t('Time zone')}<input type="text" name="tz" list="tzs" value="${esc(sched.tz)}" required autocapitalize="none"><datalist id="tzs">${zones.map(z => `<option value="${z}">`).join('')}</datalist></label>
        <p class="msg" role="alert"></p><button class="primary" type="submit">${t('Save schedule')}</button></form>`)
      + row('times', '⏱', t('Times'), times) + panel('times', `<form onsubmit="saveSchedule(event)">
        <label class="field">${t('Members can press Start playing this many minutes before play time')}<input type="number" name="mins" min="0" max="720" value="${sched.opens_minutes}" required></label>
        <label class="field">${t('Answers (in / out) close this many minutes before play time')}<input type="number" name="until" min="0" max="1440" value="${sched.rsvp_until_minutes}" required></label>
        <label class="field">${t('The sign-up section is hidden this many minutes before play time')}<input type="number" name="hide" min="0" max="1440" value="${sched.rsvp_hide_minutes}" required></label>
        <label class="field">${t('Play-day notification to people who have not answered, this many minutes before play time (0 = off)')}<input type="number" name="remind" min="0" max="1440" value="${sched.remind_minutes ?? 240}" required></label>
        <p class="msg" role="alert"></p><button class="primary" type="submit">${t('Save schedule')}</button></form>`) : ''}
      <button class="srow" onclick="go('calendar')"><span>📅 ${t('Calendar')}</span><span class="mut">${t('extra days, cancelled days, old days')} ›</span></button></div>
    <h2 class="sgroup">${t('Look')}</h2><div class="card slist">
      ${row('bg', '🖼', t('Play background'), !photosOn() ? t('Off') : dim() ? `${t('Photo dimming')} ${dim()}%` : '')}${panel('bg', `<label class="check" style="margin:0 0 12px"><input type="checkbox" role="switch" ${photosOn() ? 'checked' : ''} onchange="saveBgPhotos(this.checked)"> ${t('Photo backgrounds')}</label>
        <p class="mut" style="margin:0 0 8px">${t('Off: a clean, plain background. On: photos behind Play, Board, Photos and Stats, for everyone.')}</p>
        <p class="mut" style="margin:0 0 8px">${t('Shown behind the Play tab for everyone.')}</p>
        <button onclick="pickBg()">🖼 ${t('Change background')}</button> <button class="link" onclick="resetBg()">${t('Use default background')}</button>
        <label class="field" style="margin:12px 0 0">${t('Photo dimming')}: <b id="dimv">${dim()}%</b><input type="range" min="0" max="90" step="5" value="${dim()}" oninput="previewDim(this.value)" onchange="saveDim(this.value)"></label>`)}
</div>
    <h2 class="sgroup">${t('Insights')}</h2><div class="card slist">
      ${row('usage', '📊', t('Usage'), `${week} ${t('active, 7 days')}`, true)}${row('log', '📜', t('Activity log'), last ? esc((last.actor_name || '') + ' ' + (LOG[last.action] || (() => last.action))(last.detail)) : '', true)}</div>
    <h2 class="sgroup danger">${t('Danger zone')}</h2><div class="card slist">
      ${row('danger', '⚠', t('Reset all scores'), '')}${panel('danger', `<p class="mut" style="margin:0 0 8px">${t('Reset ALL scores? This deletes every day, match and group photo for everyone. Players and accounts are kept. This cannot be undone.')}</p><button class="danger" onclick="eraseAll()">${t('Reset all scores')}</button>`)}</div>`;
}

// admins only: how the app is used (last 30 days): who is active, which tabs, what people do, and when
function usageCard() {
  const today = tzParts().date, tabs = ['play', 'board', 'chat', 'tips', 'records', 'photos', 'stats', 'profile', 'members', 'calendar', 'admin'];
  const label = { play: t('Play'), board: t('Board'), chat: t('Chat'), tips: t('Videos'), records: t('Records'), photos: t('Photos'), stats: t('Stats'), profile: t('Profile'), members: t('Members'), calendar: t('Calendar'), admin: t('Admin tools') };
  const sum = rows => rows.reduce((x, r) => x + r.n, 0), views = usage.filter(r => tabs.includes(r.what));
  const active = days => new Set(usage.filter(r => r.day > addDays(today, -days)).map(r => r.user_id)).size;
  const pct = rows => { const tot = sum(rows); return tabs.map(k => [k, sum(rows.filter(r => r.what === k))]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${label[k]} ${Math.round(100 * n / tot)}%`).join(' · '); };
  // when: by weekday and by hour of day
  const byDow = [1, 2, 3, 4, 5, 6, 0].map(d => [d, sum(views.filter(r => dowOf(r.day) === d))]), byHour = Array.from({ length: 24 }, (_, h) => sum(views.filter(r => r.hour === h)));
  const topDow = [...byDow].sort((a, b) => b[1] - a[1])[0], two = byHour.map((n, h) => n + (byHour[h + 1] || 0)), topH = two.indexOf(Math.max(...two)), max = Math.max(1, ...byDow.map(x => x[1]));
  const bars = byDow.map(([d, n]) => `<div class="ubar"><i style="height:${Math.round(40 * n / max)}px"></i><small>${esc(dayName(d).slice(0, 2))}</small></div>`).join('');
  // what each person does
  const person = m => {
    const mine = usage.filter(r => r.user_id === m.id), pl = db.players.find(p => p.user === m.id), seen = mine.map(r => r.day).sort().pop();
    const ans = pl ? rsvps.filter(r => r.player_id === pl.id && r.updated_at) : [];
    const early = ans.length ? Math.round(ans.reduce((x, r) => x + (Date.parse(`${r.day_date}T${hhmm(playMinsOn(r.day_date))}`) - Date.parse(r.updated_at)) / 36e5, 0) / ans.length) : null;
    const recorded = db.days.reduce((x, d) => x + d.matches.filter(mt => mt.created_by === m.id).length, 0), act = k => sum(mine.filter(r => r.what === k));
    return { m, seen, html: `<div class="urow"><b>${esc(m.username)}</b> <span class="mut">${seen ? t('last seen {date}', { date: esc(niceDate(seen)) }) : t('not seen in 30 days')}</span>
      ${mine.length ? `<small>${pct(mine.filter(r => tabs.includes(r.what)))}</small>` : ''}
      <small>✅ ${ans.length}${early !== null ? ` (${t('~{h} h before', { h: early })})` : ''} · 🏸 ${recorded} · 📷 ${act('act:photo')} · 🧾 ${receipts.filter(r => r.created_by === m.id).length} · 💬 ${act('act:whatsapp')}</small></div>` };
  };
  const people = members.map(person).sort((a, b) => (b.seen || '').localeCompare(a.seen || ''));
  return `<h2 class="sec">${t('Usage (last 30 days)')}</h2><div class="card usage">
      <div class="tiles"><div class="tile"><b>${active(7)}</b>${t('active, 7 days')}</div><div class="tile"><b>${active(30)}</b>${t('active, 30 days')}</div><div class="tile"><b>${sum(views)}</b>${t('screens opened')}</div></div>
      ${views.length ? `<p><b>${t('Most used')}:</b> ${pct(views)}</p><p><b>${t('Busiest')}:</b> ${esc(dayName(topDow[0]))} ${hhmm(topH * 60)}–${hhmm((topH + 2) * 60)}</p><div class="ubars">${bars}</div>` : `<p class="mut">${t('No usage counted yet.')}</p>`}
      <p class="mut hang" style="margin:8px 0 0">✅ ${t('answers')} · 🏸 ${t('matches recorded')} · 📷 ${t('photos')} · 🧾 ${t('receipts')} · 💬 ${t('WhatsApp shares')}</p>
      ${people.map(x => x.html).join('')}</div>`;
}

// admins only: who did what (written by the database itself, nobody can edit it)
const LOG = {
  delete_day: d => t('deleted the day {date} with {matches}', { date: d.date, matches: tp('{n} matches', d.matches) }),
  delete_match: d => t('removed match {n} of {date}', { n: d.n, date: d.date }),
  close_day: d => t('closed the day {date}', d), reopen_day: d => t('reopened the day {date}', d), reset_day: d => t('reset the day {date}', d),
  mark_play_date: d => d.kind === 'extra' ? t('added an extra play day on {date}', d) : t('cancelled the play day {date}', d), clear_play_date: d => t('cleared the mark on {date}', d), call_off_extra: d => t('cancelled the extra game on {date}', d), restore_extra: d => t('brought back the extra game on {date}', d),
  delete_photo: d => t('deleted the photo of {date}', d), remove_player: d => t('removed the player {name}', d),
  make_admin: d => t('made {name} an admin', { name: d.username }), remove_admin: d => t('removed admin rights from {name}', { name: d.username }),
  remove_account: d => t('removed the account of {name}', { name: d.username }), merge_players: d => t('merged {merged} into {kept}', d), edit_schedule: () => t('changed the play schedule'),
};
function logCard() {
  if (!isAdmin()) return '';
  const when = r => new Date(r.at).toLocaleString(LOCALE[lang], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const rows = logAll ? adminLog : adminLog.slice(0, 5);   // the latest 5; the rest one tap away
  return `<h2 class="sec">${t('Activity log')}</h2><div class="card log">${rows.map(r => `<div><span class="mut">${when(r)}</span>
    <b>${esc(r.actor_name || t('system'))}</b> ${esc((LOG[r.action] || (() => r.action))(r.detail))}</div>`).join('') || `<p class="mut">${t('No activity yet.')}</p>`}
    ${adminLog.length > 5 ? `<button class="link" onclick="logAll=!logAll;render()">${logAll ? t('Show less') : t('Show all ({n})', { n: adminLog.length })}</button>` : ''}</div>`;
}

let urls = {}, urlsAt = 0;   // signed photo links (they last an hour: renewed after 50 minutes)
// the photos of a night as a row of thumbnails (tap: the viewer); filled in after the page is drawn (signed links)
const nightStrip = d => { const ps = photosOf(d); return ps.length ? `<div class="nstrip">${ps.slice(0, 5).map((p, i) => `<button onclick="openPhoto(${d.id}, ${i})" aria-label="${t('Photo {i} of {n}', { i: i + 1, n: ps.length })}"><img data-path="${esc(p.path)}" alt="">${i === 4 && ps.length > 5 ? `<b>+${ps.length - 5}</b>` : ''}</button>`).join('')}</div>` : ''; };
async function fillThumbs(root = document) {
  if (Date.now() - urlsAt > 50 * 60e3) { urls = {}; urlsAt = Date.now(); }
  const imgs = [...root.querySelectorAll('img[data-path]')], need = [...new Set(imgs.map(i => i.dataset.path).filter(p => !urls[p]))];
  if (need.length) { const r = await sb.storage.from('photos').createSignedUrls(need, 3600); if (!r.error) for (const x of r.data) urls[x.path] = x.signedUrl; }
  imgs.forEach(i => { if (urls[i.dataset.path]) i.src = urls[i.dataset.path]; });
}
async function gallery() {
  if (photosTab === 'receipts') return receiptList();
  const days = db.days.filter(d => photosOf(d).length).reverse();
  const an = analyse(db.days, db.players);   // the trophy goes to the player of the night
  if (view !== 'photos') return;
  // any player: add photos to an earlier night
  const old = db.days.filter(d => d.closed && d.matches.length).sort((a, b) => a.date < b.date ? 1 : -1);
  gal.innerHTML = (old.length ? `<div class="card addold"><label class="field" style="margin:0">📷 ${t('Add photos to an earlier day')}<select id="oldday">${old.map(d => `<option value="${d.id}">${esc(niceDate(d.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))} · ${tp('{n} matches', d.matches.length)}</option>`).join('')}</select></label>
      <button class="primary" onclick="photo(+document.getElementById('oldday').value)">📷 ${t('Add photos')}</button></div>` : '') + (days.length ? `<div class="grid">${days.map(d => { const ps = photosOf(d), cover = coverOf(d);
      return `<div class="cell"><button onclick="openPhoto(${d.id}, ${Math.max(0, ps.findIndex(p => p.path === cover))})">
      <img data-path="${esc(cover)}" alt=""><span>${esc(d.date)} · ${tp('{n} matches', d.matches.length)}<br>🏆 ${(top => top ? name(top.id) : '-')(playerOfNight(an, d.id))}${KINDS.map(([k, e]) => { const n = reactions.filter(r => r.day_id === d.id && r.kind === k).length; return n ? ` ${e}${n}` : ''; }).join('')}</span></button>
      ${ps.length > 1 ? `<span class="pcount">📷 ${ps.length}</span>` : ''}</div>`; }).join('')}</div>`
    : emptyState('photos', t('No photos yet.'), t('After a match night, anyone can add photos of it.')));
  minimalize(gal); fillThumbs(gal);
}
function tipsView() {
  const T = TOPICS(), shown = tips.filter(x => tipTopic === 'all' || x.topic === tipTopic), used = Object.keys(T).filter(k => tips.some(x => x.topic === k));
  return groupSeg() + (isAdmin() ? `<button class="add" onclick="tipForm()">➕ ${t('Add a video tip')}</button>` : '')
    + (used.length > 1 ? `<div class="chips" style="margin:0 0 10px"><button class="chip ${tipTopic === 'all' ? 'in' : ''}" onclick="tipTopic='all';render()">${t('All')}</button>${used.map(k => `<button class="chip ${tipTopic === k ? 'in' : ''}" onclick="tipTopic='${k}';render()">${T[k]}</button>`).join('')}</div>` : '')
    + (shown.length ? `<div class="tips">${shown.map(x => { const y = x.url && ytId(x.url);
      return `<div class="tip card">${x.video_path ? `<button class="thumb other" onclick="playTip(${x.id})" aria-label="${t('Play video')}: ${esc(x.title)}"><span>▶</span><small>📱 ${t('Phone video')}</small></button>` : y ? `<button class="thumb" onclick="playTip(${x.id})" aria-label="${t('Play video')}: ${esc(x.title)}"><img src="https://i.ytimg.com/vi/${y}/mqdefault.jpg" alt="" loading="lazy"><span>▶</span></button>`
          : `<a class="thumb other" href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="${esc(x.title)}"><span>▶</span><small>${esc(new URL(x.url).hostname.replace(/^www\./, ''))}</small></a>`}
        <div class="tbody"><b>${esc(x.title)}</b><small class="mut">${T[x.topic] || ''}</small>${x.note ? `<p>${esc(x.note)}</p>` : ''}</div>
        ${isAdmin() ? `<button class="link danger tdel" onclick="delTip(${x.id})" aria-label="${t('Remove this video tip?')}">✕</button>` : ''}</div>`; }).join('')}</div>`
      : emptyState('video', t('No video tips yet.'), isAdmin() ? t('Add the first one above: paste a link to a video.') : t('Your admins can add videos here.')));
}
async function receiptList() {
  const sig = {}, paths = receipts.map(r => r.photo_path).filter(Boolean);
  if (paths.length) for (const x of ok(await sb.storage.from('photos').createSignedUrls(paths, 3600))) sig[x.path] = x.signedUrl;
  if (view !== 'photos') return;
  const who = r => esc((members.find(m => m.id === r.created_by) || {}).username || '?');
  gal.innerHTML = `<button class="add" onclick="addReceipt()">🧾 ${t('Add a receipt')}</button>` + (receipts.length ? `<div class="card" style="padding:4px 16px">${receipts.map(r => `<div class="member">
      <a href="${sig[r.photo_path] || '#'}" target="_blank" rel="noopener" style="display:flex;gap:12px;align-items:center;color:inherit;text-decoration:none;flex:1;min-width:0">
        ${sig[r.photo_path] ? `<img src="${sig[r.photo_path]}" alt="${t('Receipt')}" style="width:52px;height:52px;object-fit:cover;border-radius:8px">` : '🧾'}
        <span style="min-width:0"><b>${esc(r.note || t('Receipt'))}</b>${r.amount != null ? ` · ${(+r.amount).toFixed(2)}` : ''}<br><span class="mut" style="margin:0">${who(r)} · ${esc(niceDate(r.created_at.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' }))}</span></span></a>
      ${r.created_by === session.user.id || isAdmin() ? `<button class="link danger" onclick="removeReceipt(${r.id})" aria-label="${t('Delete this receipt?')}">✕</button>` : ''}</div>`).join('')}</div>`
    : emptyState('receipt', t('No receipts yet.'), t('Add one when you pay for an extra court or shuttles.')));
  minimalize(gal);
}
// a night's photos, one at a time (swipe): who added it, save / share it, the night's reactions and result card; its player or an admin deletes it
async function openPhoto(id, start = 0) {
  const d = db.days.find(x => x.id === id), ps = photosOf(d); if (!ps.length) return;
  await fillThumbs({ querySelectorAll: () => ps.map(p => ({ dataset: { path: p.path } })) });
  const by = p => { const pl = p.created_by && db.players.find(x => x.user === p.created_by); return pl ? t('Added by {name}', { name: esc(pl.name) }) : ''; };
  const el = document.createElement('div'); el.id = 'lb';
  el.innerHTML = `<div class="lbstrip">${ps.map(p => `<img src="${urls[p.path] || ''}" alt="${t('Group photo')}">`).join('')}</div>
    <p class="lbinfo" aria-live="polite"></p><div class="actions" id="rx" style="margin:0"></div><div class="actions">
    <button id="cd">📤 ${t('Result card')}</button><button id="sv">⬇ ${t('Save')}</button>
    ${navigator.canShare ? `<button id="sh">${t('Share')}</button>` : ''}<button id="ad">📷 ${t('Add photos')}</button>
    <button id="rm" class="danger">${t('Delete')}</button><button id="cl">${t('Close')}</button></div>`;
  document.body.append(el); minimalize(el);
  lbDay = id; drawReactions();
  const strip = el.querySelector('.lbstrip'), info = el.querySelector('.lbinfo'), rm = el.querySelector('#rm');
  const at = () => Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth));
  const show = () => { const i = at(), p = ps[i]; info.textContent = [ps.length > 1 ? `${i + 1} / ${ps.length}` : '', by(p)].filter(Boolean).join(' · '); rm.hidden = !canDropPhoto(p); };
  strip.onscroll = show; strip.scrollLeft = start * strip.clientWidth; show();
  const file = async () => { const p = ps[at()]; return new File([await (await fetch(urls[p.path])).blob()], `badminton-${d.date}-${at() + 1}.jpg`, { type: 'image/jpeg' }); };
  const close = () => { el.remove(); lbDay = null; };
  el.querySelector('#cl').onclick = close;
  el.querySelector('#cd').onclick = () => shareCard(id);
  el.querySelector('#ad').onclick = () => { close(); photo(id); };
  el.querySelector('#sv').onclick = async () => { const f = await file(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const sh = el.querySelector('#sh'); if (sh) sh.onclick = async () => { const f = await file(); if (navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); };
  rm.onclick = () => { const p = ps[at()]; close(); removePhoto(id, p.path); };
}
const drawReactions = () => { const el = document.getElementById('rx'); if (el && lbDay) el.innerHTML = reactionBar(lbDay); };
// two icon sets, chosen by an admin for everyone: the neon pictures, or minimal line icons that take the text colour
// LINE and COIN (the icon data) live in js/icons.js
// minimal set: the emoji used as icons anywhere in the app become line icons (reactions, medals and badges stay as they are)
const EMO = { '⏰': 'clock', '👁': 'eye', '💬': 'chat', '📅': 'calendar', '✅': 'check', '❌': 'cross', '✕': 'cross', '⏳': 'clock', '✎': 'pencil', '📤': 'share', '🔔': 'bell',
  '🧾': 'receipt', '🖼': 'image', '🚫': 'ban', '↺': 'undo', '↶': 'undo', '🗑': 'trash', '▶': 'go', '🔒': 'lock', '✉': 'mail', '🏁': 'flag', '📷': 'photos',
  '📊': 'stats', '🏆': 'board', '🏸': 'play', '👥': 'members', '❔': 'help', '❓': 'help', '⚙': 'gear', '⚠': 'warn', '🔑': 'admin', '⬇': 'save', '➕': 'plus', '🎬': 'video', '🎯': 'target', '🔗': 'link',
  '🌐': 'globe', '🙈': 'eyeoff', '🌗': 'contrast', '🎨': 'contrast', '🔓': 'unlock', '⭐': 'star', '👑': 'crown', '🎁': 'gift', '🏅': 'medal', '😈': 'bolt', '📱': 'phone', '👤': 'user',
  '💯': 'check', '🔥': 'flame', '🔄': 'undo', '📈': 'trend', '🗓': 'calendar', '📆': 'calendar', '🎖': 'medal', '🤝': 'members', '🐦': 'sun', '🧊': 'snow', '🐺': 'user', '🃏': 'stats' };
const EMO_RE = new RegExp('(' + Object.keys(EMO).join('|') + ')\uFE0F?', 'gu');
function minimalize(root) {
  if (!root) return;
  const skip = n => /^(OPTION|SELECT|TEXTAREA|SCRIPT|STYLE|TITLE)$/.test(n.parentNode.nodeName) || n.parentNode.closest('#rx, .podium, .rx, .lic');
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), hits = [];
  while (w.nextNode()) { EMO_RE.lastIndex = 0; if (EMO_RE.test(w.currentNode.data) && !skip(w.currentNode)) hits.push(w.currentNode); }
  for (const n of hits) { const s = document.createElement('span'); s.innerHTML = esc(n.data).replace(EMO_RE, (_, e) => svgIcon(EMO[e], 'inl i-' + EMO[e])); n.replaceWith(...s.childNodes); }
}
// ---- motion on Play. The one authored moment: after a result, the players glide from where they were to where they
// play next (team 1, team 2 or resting), so the rotation explains itself. Everything else is feedback that plays once per
// change (never on a mere redraw): the "won" note, a result waiting for you, and the results arriving when a night closes.
// With reduced motion nothing travels; things fade in instead.
let motionSeen = { day: null, n: -1, closed: false }, motion = null, winPending = false, heldAnims = [];
// the win popup closed: the teams, waiting in their old places under it, glide to the new ones now, where everyone sees it
function releaseGlide() { winPending = false; if (motion && motion.glideAt === null) { motion.glideAt = performance.now(); heldAnims.forEach(a => a.play()); heldAnims = []; }
  setTimeout(() => view === 'play' && teamNote(), 450); }   // then the "New teams" arrows swap, once the players have moved   // motion: the change being animated, so a redraw mid-way carries on
const seenCards = new Set(), EASE = 'cubic-bezier(.16,1,.3,1)';
const playRects = () => new Map([...document.querySelectorAll('#app [data-pid]')].map(e => [e.dataset.pid, (e.querySelector('.av') || e).getBoundingClientRect()]));
function playMotion(before) {
  const d = cur(); if (!d || !Element.prototype.animate) return;
  const same = motionSeen.day === d.id, changed = same && motionSeen.n !== d.matches.length && !d.closed, closedNow = same && !motionSeen.closed && d.closed;
  motionSeen = { day: d.id, n: d.matches.length, closed: d.closed };
  if (changed || closedNow) motion = { at: performance.now(), before, changed, closedNow, glideAt: changed && winPending ? null : performance.now() };
  if (closedNow) nightShow();
  // glideAt: when the teams start gliding; null while the win popup is up (they wait in their old places under it, see releaseGlide)
  const now = performance.now(), t = motion ? now - motion.at : Infinity, held = !!motion && motion.changed && motion.glideAt === null, tg = held ? 0 : motion ? now - motion.glideAt : Infinity;
  if (t < (motion && motion.closedNow ? 1700 : 900) || held || tg < 900) {   // a new change, or a redraw (the server's answer, a live update) while one is still playing: continue where it is
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, go_ = (e, kf, o, at = t) => { const a = e.animate(kf, { easing: EASE, fill: 'backwards', ...o }); a.currentTime = at; return a; };
    if (held) heldAnims = [];
    const glide = (e, kf, o) => { const a = go_(e, kf, o, tg); if (held) { a.pause(); heldAnims.push(a); } };
    const rise = dy => calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }];
    if (motion.changed) {
      // in the teams the whole chip (avatar and name) glides, so nobody's name ever disappears; for the resting row only the
      // avatar flies in (it changes size) and its "Resting: name" label fades in on arrival
      document.querySelectorAll('#app [data-pid]').forEach((e, i) => {
        const face = e.querySelector('.av') || e, a = motion.before.get(e.dataset.pid), b = face.getBoundingClientRect();
        const dx = a ? a.left + a.width / 2 - b.left - b.width / 2 : 0, dy = a ? a.top + a.height / 2 - b.top - b.height / 2 : 0, k = a ? a.width / b.width || 1 : 1;
        if (a && Math.abs(dx) + Math.abs(dy) <= 2) return;   // stayed put: nothing to show
        if (!a || calm) return glide(e, [{ opacity: .3 }, { opacity: 1 }], { duration: 200 });
        const o = { duration: 420, delay: i * 30 }, rest = e.classList.contains('rest');
        const mover = rest ? face : e; mover.style.position = 'relative'; mover.style.zIndex = 5;   // above the other card while flying
        glide(mover, [{ transform: `translate(${dx}px, ${dy}px)${rest ? ` scale(${k})` : ''}` }, { transform: 'none' }], o);
        if (!rest && Math.abs(k - 1) > .02) glide(face, [{ transform: `scale(${k})` }, { transform: 'none' }], o);   // coming on from the resting row: the avatar grows
        if (rest) glide(e.querySelector('.lbl'), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: i * 30 + 260 });
      });
      const note = document.querySelector('#app .stage .toast'); if (note && t < 900) go_(note, rise(8), { duration: 220 });
    }
    if (motion.closedNow && t < 1700) { const after = fxOn() && !calm ? (LOTTIE.potn ? 100 : 650) : 0;   // the drawn trophy lands at 650; the Lottie one comes with the card
      [...app.children].filter(e => !e.matches('.top, .strip, h1, h1 + .mut')).forEach((e, i) => go_(e, rise(14), { duration: 450, delay: after + Math.min(i, 5) * 80 })); }
  }
  document.querySelectorAll('#app .rescard:not(.done)').forEach(e => { if (!seenCards.has(e.textContent)) { seenCards.add(e.textContent); e.animate(matchMedia('(prefers-reduced-motion: reduce)').matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE }); } });
}
const calmNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// every motion below plays from the moment its change happened, so a redraw half-way (the server's answer, a live update) carries on
const runAt = (t, fill) => (e, kf, o) => { const a = e.animate(kf, { easing: EASE, fill, ...o }); a.currentTime = t; return a; };

// ---- signing up: the line-up makes room, your row arrives from the "I'm in" button and the "n in" count rolls over
let rsvpSig = null, rsvpMo = null;
const rowTops = () => new Map([...document.querySelectorAll('#app [data-rp]')].map(e => [e.dataset.rp, e.getBoundingClientRect().top - e.parentNode.getBoundingClientRect().top]));
const rsvpSnap = () => { const cards = [...document.querySelectorAll('#app .rsvp[data-day]')], inBtn = document.querySelector(`#app .rsvp[data-day="${nextPlayDate()}"] .seg button`);
  return { cards: cards.length, rows: rowTops(),
    counts: new Map(cards.map(c => [c.dataset.day, (c.querySelector('.rcount') || {}).textContent])), btn: inBtn && inBtn.getBoundingClientRect(),
    ons: new Set(cards.flatMap(c => [...c.querySelectorAll('.seg button')].map((b, i) => b.classList.contains('on') ? c.dataset.day + i : '')).filter(Boolean)) }; };
function rsvpMotion(o) {
  const key = rsvps.map(r => r.day_date + ' ' + r.player_id + ' ' + r.status).sort().join(), was = rsvpSig; rsvpSig = key;
  if (was !== null && was !== key && o.cards) rsvpMo = { at: performance.now(), o };   // o.cards: Play was already on screen (not just opened)
  const t = rsvpMo ? performance.now() - rsvpMo.at : Infinity; if (t >= 700 || !Element.prototype.animate) return;
  const b = rsvpMo.o, calm = calmNow(), run = runAt(t, 'backwards'), mine = db.players.find(p => p.user === session.user.id);
  const now = rowTops();
  document.querySelectorAll('#app [data-rp]').forEach(e => { const a = b.rows.get(e.dataset.rp), dy = a - now.get(e.dataset.rp);
    if (a != null) { if (!calm && Math.abs(dy) > 1) run(e, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 360 }); return; }
    const face = e.querySelector('.ph'); [...e.children].filter(c => c !== face).forEach(c => run(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: calm ? 0 : 220 }));
    if (!face) return;
    if (calm) return run(face, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    const f = face.getBoundingClientRect(), from = mine && +e.dataset.rp === mine.id && b.btn;
    face.style.position = 'relative'; face.style.zIndex = 5;
    run(face, from ? [{ transform: `translate(${from.left + from.width / 2 - f.left - f.width / 2}px, ${from.top + from.height / 2 - f.top - f.height / 2}px) scale(.6)`, opacity: .5 }, { transform: 'none', opacity: 1 }]
      : [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: from ? 480 : 300 });
  });
  document.querySelectorAll('#app .rsvp[data-day]').forEach(c => { const n = c.querySelector('.rcount'), was_ = b.counts.get(c.dataset.day);
    if (n && was_ != null && was_ !== n.textContent) run(n, calm ? [{ opacity: .2 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(.6em)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
    if (!calm) c.querySelectorAll('.seg button').forEach((x, i) => { if (x.classList.contains('on') && !b.ons.has(c.dataset.day + i)) run(x, [{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 240 }); });
  });
}

// ---- a result confirmed: the card stamps a check, the winners' rating change rises, then the card folds away
let doneCards = []; const DONE_MS = 1700;
function cardDone(day, n, declined = false) {
  const e = document.querySelector(`#app [data-rc="${day}-${n}"]`), c = { day, n, declined, at: performance.now(), h: e ? e.offsetHeight : 0 };
  doneCards.push(c); setTimeout(() => { doneCards = doneCards.filter(x => x !== c); if (view === 'play') render(); }, DONE_MS + 30);
}
function doneMotion() {
  if (!Element.prototype.animate) return;
  document.querySelectorAll('#app .rescard.done').forEach(e => { const c = doneCards.find(x => `${x.day}-${x.n}` === e.dataset.rcd); if (!c) return;
    const t = performance.now() - c.at, calm = calmNow(), run = runAt(t, 'both'), h = e.offsetHeight, st = e.querySelector('.stamp'), g = e.querySelector('.gain'), ease = EASE;
    run(e, calm ? [{ opacity: 1 }, { opacity: 1, offset: .82 }, { opacity: 0, offset: .92 }, { opacity: 0 }]
      : [{ height: (c.h || h) + 'px', easing: ease }, { height: h + 'px', offset: .18 }, { height: h + 'px', opacity: 1, offset: .82 }, { height: h + 'px', opacity: 0, offset: .88, easing: 'cubic-bezier(.4,0,.2,1)' },
         { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', marginBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px' }], { duration: DONE_MS, easing: 'linear' });
    if (st) run(st, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.4) rotate(-25deg)' }, { opacity: 1, transform: 'scale(1.12)', offset: .6 }, { transform: 'none' }], { duration: 380, delay: 60 });
    if (g) run(g, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 260 });
  });
}

// ---- something new in your collection: the first time you see it, its coin drops into place and a gold ring goes out
let earnMo = null;
function earnMotion() {
  const els = [...document.querySelectorAll('#app [data-earn]')], mine = db.players.find(p => p.user === session.user.id); if (!els.length || !mine) return;
  const k = 'earned ' + mine.id; let seen = null; try { seen = JSON.parse(localStorage.getItem(k)); } catch {}
  const fresh = seen ? els.filter(e => !seen.includes(e.dataset.earn)) : [];   // no list yet (first visit, new phone): remember everything quietly
  if (!seen || fresh.length) try { localStorage.setItem(k, JSON.stringify([...new Set([...(seen || []), ...els.map(e => e.dataset.earn)])])); } catch {}
  if (fresh.length) earnMo = { at: performance.now(), keys: new Set(fresh.map(e => e.dataset.earn)) };
  const t = earnMo ? performance.now() - earnMo.at : Infinity; if (t > 1600 || !Element.prototype.animate) return;
  const calm = calmNow(), run = runAt(t, 'backwards');
  els.filter(e => earnMo.keys.has(e.dataset.earn)).slice(0, 8).forEach((e, i) => { const face = e.querySelector('.si, .av') || e;
    run(face, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(-18px) scale(1.3)' }, { opacity: 1, transform: 'translateY(2px) scale(.94)', offset: .55 }, { transform: 'none' }], { duration: 560, delay: 150 + i * 90 });
    run(e, [{ boxShadow: '0 0 0 0 rgba(201,162,39,.65)' }, { boxShadow: '0 0 0 9px rgba(201,162,39,0)' }], { duration: 700, delay: 480 + i * 90, easing: 'ease-out' });
  });
}
// ---- the night is over: a shuttlecock arcs onto a gold trophy, then everything fades and the podium is there.
// It lives outside #app, so redraws never cut it; "Confetti and sound" off skips it.
function nightShow() {
  if (!fxOn() || !Element.prototype.animate) return;
  dropShows('.nightshow');
  if (LOTTIE.potn) potnShow().then(ok => ok || drawnNight()); else drawnNight();
}
// a Lottie file (fx.js LOTTIE) played once in a square of side S at `place` (viewport px), fading out when it ends.
// delay: wait before showing it (so it appears with the card it belongs to). False when it can't play.
const dropShows = sel => document.querySelectorAll(sel).forEach(e => { if (e.anim) e.anim.destroy(); e.remove(); });   // a new one replaces a running one
async function lottieOver(path, place, S, { speed = 1, delay = 0 } = {}) {
  dropShows('.lotshow'); const t0 = performance.now();
  const el = document.createElement('div'), box = document.createElement('div');
  el.className = 'nightshow lotshow'; el.setAttribute('aria-hidden', 'true'); box.className = 'nlot';
  Object.assign(box.style, { width: S + 'px', height: S + 'px', left: place.left + 'px', top: place.top + 'px', visibility: 'hidden' });
  el.append(box); document.body.append(el);
  const anim = await playLottie(box, path); if (!anim) { el.remove(); return false; }
  el.anim = anim; anim.setSpeed(speed);
  const wait = delay - (performance.now() - t0);   // counted from the call, so a slow download never makes it late
  if (wait > 0 && !calmNow()) { anim.goToAndStop(0, true); await new Promise(r => setTimeout(r, wait)); if (!el.isConnected) return true; anim.play(); }
  box.style.visibility = ''; el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: EASE });   // arrives with its card, not ahead of it
  const out = () => el.isConnected && el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.then(() => { anim.destroy(); el.remove(); });
  calmNow() ? setTimeout(out, 1300) : anim.addEventListener('complete', out);
  return true;
}
// closing the night: the trophy goes up on the right of the "Player of the night" card as the card arrives
function potnShow() {
  const c = document.querySelector('#app .potn'); if (!c) return Promise.resolve(false);
  if (c.getBoundingClientRect().top < 0) scrollTo(0, 0);
  const r = c.getBoundingClientRect(), S = 120;
  return lottieOver(LOTTIE.potn, { left: r.right - S - 4, top: r.top + r.height / 2 - S / 2 }, S, { delay: 100 });
}
// a match won: a popup on the teams card names the winners, with the racket smashing the shuttle (in place of the confetti).
// It goes when the animation ends or on a tap (the Undo note below stays reachable); the fanfare as before.
function winShow(m) {
  if (!fxOn()) return; fanfare(); winPending = true;   // set before the redraw, so the teams wait under the popup
  requestAnimationFrame(async () => { const tm = document.querySelector('#app .stage .teams'); if (!tm) { releaseGlide(); return confetti(); }
    dropShows('.winpop');
    const w = m.win === 1 ? m.t1 : m.t2, x = analyse(db.days, db.players).log.find(e => e.day === m.day_id && e.n === m.n), gain = x && !w.some(ratingHidden) ? Math.round(K_FACTOR * (1 - x.chance)) : 0;
    const r = tm.getBoundingClientRect(), calm = calmNow(), el = document.createElement('div');
    el.className = 'winpop'; el.style.setProperty('--c', `var(--t${m.win})`);
    Object.assign(el.style, { left: r.left + scrollX + 'px', top: r.top + scrollY + 'px', width: r.width + 'px', height: r.height + 'px' });   // on the page: it stays on the cards when scrolling
    el.innerHTML = `<div class="wlot" aria-hidden="true"></div><div class="wavs" aria-hidden="true">${w.map(id => av(id, 52)).join('')}</div><div class="wtxt" role="status"></div>`;   // the winners' photos; their names follow in the live region
    document.body.append(el);
    // the live region exists first and gets its text a moment later, so screen readers announce it
    requestAnimationFrame(() => { el.querySelector('.wtxt').innerHTML = `<b>${w.length === 1 ? t('{name} won!', { name: pair(w) }) : t('{names} won!', { names: pair(w) })}</b>${gain ? `<span class="gain">+${gain}</span>` : ''}`; });
    el.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: calm ? 200 : 260, easing: EASE });
    const out = () => { if (!el.isConnected || el.closing) return; el.closing = true; el.style.pointerEvents = 'none';   // closing: taps go to the buttons again
      releaseGlide();
      el.animate([{ opacity: 1 }, { opacity: 0, transform: calm ? 'none' : 'scale(.98)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.then(() => { if (el.anim) el.anim.destroy(); el.remove(); }); };
    el.onclick = out;
    const box = el.querySelector('.wlot'), anim = await playLottie(box, LOTTIE.win);
    if (!el.isConnected) return anim && anim.destroy();
    if (!anim) { box.innerHTML = coin('trophy', 'gold'); confetti(); return setTimeout(out, 2200); }
    el.anim = anim; anim.setSpeed(1.4);
    calm ? setTimeout(out, 1800) : anim.addEventListener('complete', out);
  });
}
// "New teams": the two arrows (in the team colours) swap once when the change is first shown, after the win popup and the
// teams' glide; afterwards (redraws, coming back to Play) it is a still frame. Without the Lottie file: the line icon stays.
let teamSeen = '', teamMo = null, teamAnim = null;
async function teamNote() {
  const note = document.querySelector('#app .newteams'); if (!note || !fxOn() || !LOTTIE.swap) return;
  const key = note.dataset.key, box = note.querySelector('.ntic');
  if (teamSeen !== key && !winPending) { teamSeen = key; teamMo = { key, at: performance.now() }; }
  const wait = teamSeen !== key, since = () => teamMo && teamMo.key === key ? performance.now() - teamMo.at : Infinity;
  // the arrows already on screen (held on their first frame under the win popup): start them, no reload
  if (teamAnim && teamAnim.key === key && teamAnim.box === box && box.isConnected) { if (!wait && since() < 100 && !calmNow()) teamAnim.a.play(); return; }
  const tmp = document.createElement('span'); tmp.className = 'ntlot';
  const anim = await playLottie(tmp, LOTTIE.swap, true);   // loaded aside as a still; the line icon stays until it is ready
  if (!anim) return;
  if (!box.isConnected) return anim.destroy();
  const t = since();
  if (wait) anim.goToAndStop(0, true);                                    // under the popup: the first frame, so starting later never jumps
  else if (!calmNow() && t < 2100) anim.goToAndPlay(Math.max(0, t), false);   // the first showing, or a redraw while it plays: carry on
  box.replaceChildren(tmp);                                               // otherwise the finished still (reduced motion, later visits)
  if (teamAnim && teamAnim.a !== anim) teamAnim.a.destroy();
  teamAnim = { key, box, a: anim };
}
// the app's own drawing: a shuttlecock arcs over the header onto a gold trophy
function drawnNight() {
  const h = document.querySelector("#app h1"); if (!h) return;
  if (h.getBoundingClientRect().top < 0) { scrollTo(0, 0); }
  const r = h.getBoundingClientRect(), a = app.getBoundingClientRect(), y = r.top + r.height / 2, x0 = a.left + 10, x1 = a.right - 44, top = Math.max(16, y - 95);
  const calm = calmNow(), el = document.createElement('div'); el.className = 'nightshow'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg><path class="trail" d="M${x0 - 6} ${y + 60} Q${(x0 + x1) / 2} ${top - 40} ${x1} ${y}" pathLength="1"/></svg><span class="shut">${svgIcon('play')}</span>${coin('trophy', 'gold', 'ntro')}`;
  document.body.append(el);
  const path = el.querySelector('path'), shut = el.querySelector('.shut'), tro = el.querySelector('.ntro'), len = path.getTotalLength(), END = 1850;
  tro.style.left = x1 - 28 + 'px'; tro.style.top = y - 28 + 'px';
  const run = (e, kf, o) => e.animate(kf, { fill: 'both', ...o });
  if (calm) {
    path.remove(); shut.remove();
    run(tro, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    run(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 1300 });
  } else {
    // the shuttle follows the drawn arc point by point, cork first, so the trail's tip is always the shuttle
    const pts = Array.from({ length: 17 }, (_, i) => { const a = path.getPointAtLength(len * i / 16), b = path.getPointAtLength(Math.min(len, len * i / 16 + 1)), c = i === 16 ? path.getPointAtLength(len - 1) : a;
      const ang = Math.atan2(i === 16 ? a.y - c.y : b.y - a.y, i === 16 ? a.x - c.x : b.x - a.x) * 180 / Math.PI - 90;
      return { transform: `translate(${a.x}px, ${a.y}px) rotate(${ang}deg)` }; });
    const fly = { duration: 720, easing: 'cubic-bezier(.33,.1,.4,1)' };
    run(shut, pts, fly); run(path, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], fly);
    run(shut, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '.5' }], { duration: 120, delay: 660 });   // into the trophy
    run(tro, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1.12)', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 640, easing: EASE });
    run(tro, [{ boxShadow: '0 0 0 0 rgba(201,162,39,.6)' }, { boxShadow: '0 0 0 16px rgba(201,162,39,0)' }], { duration: 650, delay: 800, easing: 'ease-out' });
    run(path, [{ opacity: .55 }, { opacity: 0 }], { duration: 400, delay: 900 });
    run(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 1500, easing: 'ease-in' });
  }
  setTimeout(() => el.remove(), END);
}

// ---- moving between the tabs: the new page slides in from the side its tab is on (other pages just fade in)
const TABS = ['play', 'board', 'stats', 'photos', 'group'], tabOf = v => ['chat', 'tips', 'members', 'records'].includes(v) ? 'group' : v;
let shownView = null;
function pageIn(from, to) {
  if (!Element.prototype.animate) return;
  const a = TABS.indexOf(tabOf(from)), b = TABS.indexOf(tabOf(to)), dir = a < 0 || b < 0 || a === b ? 0 : Math.sign(b - a), fade = calmNow() || !dir;
  if (a >= 0 && b >= 0) return;   // between the five tabs: no animation for now (checking a reported glitch)
  [...app.children].filter(e => !e.matches('.top, .strip')).forEach(e => e.animate(fade ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateX(${dir * 18}px)` }, { opacity: 1, transform: 'none' }],
    { duration: fade ? 160 : 240, easing: EASE, fill: 'backwards' }));
}
// a coin for something you earned: a solid icon (COIN) or a place number on a metal-style disc in the item's colour
const COINC = { gold: '#c9a227', silver: '#9aa3ae', bronze: '#b8743a', orange: '#ea580c', violet: '#7c3aed', pink: '#db2777', blue: '#2563eb', teal: '#0f766e', green: '#16a34a', slate: '#4b5f55' };
const coin = (k, c, cls = '') => `<span class="coin ${cls}" style="--c:${COINC[c] || c}" aria-hidden="true">${/^\d$/.test(k) ? `<b>${k}</b>` : `<svg viewBox="0 0 256 256" fill="currentColor"><path d="${COIN[k]}"/></svg>`}</span>`;
const medal = i => coin(String(i + 1), ['gold', 'silver', 'bronze'][i]);
const svgIcon = (k, cls = '') => `<svg class="lic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINE[k]}</svg>`;
const ICON = svgIcon, topIcon = svgIcon;   // one icon family: line icons that follow the light or dark theme
// what waits for me on Play: invitations to extra games, results to confirm, late-answer requests I can open
const todoCount = () => invites().length + (resultCards().match(/data-rc=/g) || []).length + unlocks.filter(u => !u.opened && runs(u.day_date) && u.day_date >= tzParts().date).length;
const NAV = { play: () => ICON('play') + '<span>' + t('Play') + '</span>' + (n => n ? `<i class="cbadge">${n}</i>` : '')(session && loaded ? todoCount() : 0), board: () => ICON('board') + '<span>' + t('Board') + '</span>',
  group: () => svgIcon(chatOn ? 'chat' : 'members') + '<span>' + t('Group') + '</span>' + (session && loaded && chatOn && chatUnread() ? `<i class="cbadge">${chatUnread()}</i>` : ''), photos: () => ICON('photos') + '<span>' + t('Photos') + '</span>', stats: () => ICON('stats') + '<span>' + t('Stats') + '</span>' };

// an empty screen: an icon, what is missing, how it fills up, and the next step
const emptyState = (icon, title, text, action = '') => `<div class="empty">${svgIcon(icon)}<b>${title}</b><span class="mut">${text}</span>${action}</div>`;
// grey placeholder blocks while the data loads (the screen reader hears "Loading…")
const skeleton = () => `<div class="skel" role="status" aria-label="${t('Loading…')}"><i style="width:55%;height:34px"></i><i style="height:120px"></i><i style="height:64px"></i><i style="height:64px"></i><i style="height:64px"></i></div>`;
function render() {
  if (session && loaded && view !== lastTracked) { lastTracked = view; track(view); }
  if (view === 'admin' && !isAdmin()) view = 'play';
  if (view === 'chat' && session && loaded) markChatSeen();
  document.documentElement.style.setProperty('--dim', dim() / 100);
  document.body.classList.toggle('out', !session); document.body.classList.toggle('clean', !photosOn());
  document.body.dataset.view = session ? view : '';
  document.documentElement.lang = lang;
  document.querySelectorAll('nav button').forEach(b => { b.innerHTML = NAV[b.dataset.v](); b.setAttribute('aria-current', b.dataset.v === view || (b.dataset.v === 'group' && (view === 'chat' || view === 'tips' || view === 'records' || view === 'members')) ? 'page' : ''); });
  if (!sb) { app.innerHTML = `<h1>${t('Almost there')}</h1><p class="mut">${t('Add your Supabase URL and key to config.js (see SETUP.md).')}</p>`; return; }
  if (!authReady) { app.innerHTML = skeleton(); return; }
  if (!session) { app.innerHTML = login_(); return; }
  if (!loaded) { app.innerHTML = skeleton(); return; }
  const mp = db.players.find(p => p.user === session.user.id);
  const top = `<div class="top"><button class="me" onclick="go('profile')" aria-label="${t('Profile')}">${mp ? av(mp.id, 44) : '👤'}<span class="col"><span class="n">${esc(me.username || '')}</span></span></button>
    <span class="bar"><button class="link ico" id="helpbtn" onclick="showHelp()" aria-label="${t('How it works')}" title="${t('How it works')}">${topIcon('help')}</button>
      <details class="tmenu" ${topMenu ? 'open' : ''} ontoggle="topMenu=this.open"><summary class="link ico" aria-label="${t('More')}" title="${t('More')}">${svgIcon('more')}</summary><div class="tpop">
        ${isAdmin() ? `<button class="link" onclick="topMenu=false;adminPage='';admPanel='';go('admin')" aria-label="${t('Admin tools')}">${topIcon('admin')}<span>${t('Admin tools')}</span></button>` : ''}
        ${me.is_admin ? `<button class="link" onclick="topMenu=false;toggleView()" aria-label="${asMember ? t('Back to admin') : t('View as member')}">${svgIcon(asMember ? 'admin' : 'eye')}<span>${asMember ? t('Back to admin') : t('View as member')}</span></button>` : ''}
        <button class="link" onclick="topMenu=false;logout()">${topIcon('logout')}<span>${t('Log out')}</span></button></div></details></span></div>`;
  const behind = me.is_admin && dbBehind ? `<div class="strip"><span>⚠️ ${t('The database is missing updates, so some buttons may fail. Apply the newest migrations in Supabase (see SETUP.md).')}</span></div>` : '';
  const strip = behind;
  const nearEnd = view === 'chat' && innerHeight + scrollY >= document.body.scrollHeight - 120;   // reading older messages: do not jump
  const before = view === 'play' ? playRects() : null, rbefore = view === 'play' ? rsvpSnap() : null;
  app.innerHTML = top + strip + (view === 'play' ? playPage() : view === 'board' ? board() : view === 'members' ? membersView() : view === 'admin' && isAdmin() ? adminView() : view === 'profile' ? profileView() : view === 'stats' ? statsView() : view === 'calendar' ? calendarView() : view === 'chat' && chatOn ? chatView() : view === 'tips' ? tipsView() : view === 'records' ? recordsView() : view === 'backfill' && bf ? backfillView() : `<h1>${t('Photos')}</h1><div class="seg" style="margin-bottom:12px"><button class="${photosTab === 'photos' ? 'on' : ''}" onclick="photosTab='photos';render()">📷 ${t('Photos')}</button><button class="${photosTab === 'receipts' ? 'on' : ''}" onclick="photosTab='receipts';render()">🧾 ${t('Receipts')}</button></div><div id="gal"></div>`);
  drawReactions();
  if (before) playMotion(before);
  if (view === 'play' && !lottieWarm && (d => d && d.started && !d.closed)(cur())) warmLottie();
  const sl = document.querySelector('.slides'); shownSlide = slideIdx; if (sl && slideIdx) sl.scrollLeft = slideIdx * sl.clientWidth;
  minimalize(app);
  if (shownView && shownView !== view) pageIn(shownView, view);
  if (view !== 'play' && winPending) { dropShows('.winpop'); releaseGlide(); }   // leaving Play closes the win popup
  shownView = view;
  if (rbefore) rsvpMotion(rbefore);
  if (view === 'play') { doneMotion(); teamNote(); fillThumbs(app); }
  if (view === 'stats') earnMotion();
  if (view === 'stats') { const k = [...document.querySelectorAll('.cslide')].findIndex(x => x.classList.contains('on')); if (k > 0) deckTo(k, false); shapeDeck(); if (dealtFor !== statsVisit) { dealtFor = statsVisit; dealDeck(); } fillCards(); }
  if (view !== 'stats') statsVisit++;
  let cf = document.querySelector('.cform');   // made once, outside #app: redraws never interrupt typing
  if (!cf && session) { cf = document.createElement('form'); cf.className = 'cform'; cf.onsubmit = sendChat; document.body.append(cf); }
  if (cf) {
    if (cf.dataset.lang !== lang) { cf.dataset.lang = lang; cf.innerHTML = `<input type="text" name="body" maxlength="1000" autocomplete="off" placeholder="${t('Message')}"><button class="primary" type="submit" aria-label="${t('Send')}">➤</button>`; }
    cf.hidden = !(session && chatOn && view === 'chat');
  }
  if (view === 'chat' && (nearEnd || chatJump)) {   // opening: start at the first unread message; later: follow new messages unless reading older ones
    const mark = chatJump && app.querySelector('.cnew'); chatJump = false;
    mark ? mark.scrollIntoView({ block: 'center' }) : scrollTo(0, document.body.scrollHeight);
  }
  if (view === 'photos') gallery().catch(e => { gal.innerHTML = `<p class="msg">${esc(friendly(e))}</p>`; });
}

// ---- guided tour: a spotlight on each part of the app with a short explanation (first run, and from the help screen)
const TOUR = () => [
  ['.invite, .rsvp', '👋 ' + t('Welcome!'), t('Before each play day tap “I\'m in” or “I\'m out” here. The player list fills itself from the answers.')],
  ['.rsvp [aria-expanded]', '🔔 ' + t('Details and reminders'), t('Tap Details to see everyone\'s answers and turn on notifications: on play days your phone reminds you if you have not answered yet.')],
  ['.rsvp [aria-label="Share on WhatsApp"]', '💬 ' + t('WhatsApp'), t('Send the sign-up to your WhatsApp group with one tap.')],
  ['.rsvp [aria-label="Calendar"]', '📅 ' + t('Extra games'), t('Open the calendar to add an extra game on another day, with its time and answer deadline. Everyone gets asked if they join.')],
  ['.pcount, #app ol', '🔢 ' + t('3, 4 or 5 players'), t('5 players: new teams every match, one rests. 4 players: the same teams play best of 3, then change. 3 players: singles, the winner stays on, at most 3 games in a row.')],
  ['#app ol .row', '👥 ' + t('The players'), t('The first ones in the list play, the others sit out. Move people with ▲ ▼.')],
  ['.startbar, [onclick="start()"], #app ol .row', '▶️ ' + t('Start playing'), t('It opens shortly before play time. Then tap a team to record its win. Someone leaving early or arriving late? Use ⋯ More during play.')],
  ['.teams', '🏆 ' + t('Record the winner'), t('Tap the team that won. Everyone sees the scores live, and Undo fixes a wrong tap for 10 seconds.')],
  ['nav [data-v=board]', '🏆 ' + t('Board'), t('Rating points won that night, that month, and your rating over all time. Tap a player for their stats.')],
  ['nav [data-v=stats]', '📊 ' + t('Stats'), t("Everyone's player card: swipe through the deck and tap a card to flip it. Below it is your own season: partners, rivals and your collection.")],
  ['nav [data-v=photos]', '📷 ' + t('Photos'), t('The group photo of each day, and receipts for extra courts or shuttles.')],
  ['nav [data-v=group]', '💬 ' + t('Group'), t('Video tips to get better, the group Records, and Members: everyone in the group and who is coming.')],
  ['.top .me', '🙂 ' + t('Your profile'), t('Tap your photo for your profile: picture, language, light or dark theme and privacy.')],
  ['.tmenu', '⋯ ' + t('More'), t('Log out is in this menu, and for admins also the admin tools and "view as member".')],
  ['#helpbtn', '❔ ' + t('Help'), t('Badminton rules, the rotation and this tour are always here.')],
];
function startTour() {
  helpShown = true; go('play');
  document.getElementById('tour')?.remove();
  const steps = TOUR().filter(([sel]) => { const el = document.querySelector(sel); return el && el.getClientRects().length; });
  const el = document.createElement('div'); el.id = 'tour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="spot"></div><div class="tip" aria-live="polite"></div>';
  document.body.append(el);
  let i = 0;
  const end = () => { try { localStorage.setItem('seenHelp', '1'); } catch {} el.remove(); removeEventListener('resize', show); };
  function show() {
    const [sel, title, text] = steps[i], target = document.querySelector(sel);
    if (!target) return end();
    target.scrollIntoView({ block: 'center' });
    const r = target.getBoundingClientRect(), spot = el.querySelector('.spot'), tip = el.querySelector('.tip'), pad = 6;
    Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + 2 * pad + 'px', height: r.height + 2 * pad + 'px' });
    tip.innerHTML = `<b>${title}</b><p>${text}</p><div class="tnav"><span class="mut">${i + 1} / ${steps.length}</span>
      <button class="link" id="tskip">${t('Skip')}</button>${i ? `<button id="tback">${t('Back')}</button>` : ''}<button class="primary" id="tnext">${i === steps.length - 1 ? t('Done') : t('Next')}</button></div>`;
    minimalize(tip);
    const below = r.bottom + 12 + tip.offsetHeight < innerHeight;  // the bubble goes under the highlight when it fits, otherwise above
    tip.style.top = (below ? r.bottom + pad + 10 : Math.max(8, r.top - pad - 10 - tip.offsetHeight)) + 'px';
    tip.querySelector('#tnext').onclick = () => (++i < steps.length ? show() : end());
    tip.querySelector('#tskip').onclick = end;
    if (i) tip.querySelector('#tback').onclick = () => { i--; show(); };
    tip.querySelector('#tnext').focus();
  }
  el.onkeydown = e => { if (e.key === 'Escape') end(); };
  addEventListener('resize', show);
  steps.length ? show() : end();
}
