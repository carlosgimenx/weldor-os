import { normalize, accessKey, intro, assignment, reports, matchesReport, records, mail, annexReply } from './game.mjs';

const $ = id => document.getElementById(id);
const preview = location.pathname.endsWith('/pruebas.html');
const storageKey = preview ? 'weldor-04-preview' : 'weldor-04';
const fresh = () => ({ id: crypto.randomUUID(), started: false, logged: false, reports: [], seen: [], annexSent: false, purgedAt: null, subscribed: false });
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.id && Array.isArray(saved.reports) && Array.isArray(saved.seen)) return saved;
  } catch {}
  return fresh();
}
let state = load();
let config = {};
let syncPending = false;
let syncTask;
let active = 'Correo imperial';
let countdownNode;
const stage = () => state.reports.length;
const mobile = matchMedia('(max-width: 720px)');
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
}
function mark(id) {
  if (!state.seen.includes(id)) {
    state.seen.push(id);
    save();
  }
}
function node(tag, label = '', cls = '') {
  const item = document.createElement(tag);
  item.textContent = label;
  if (cls) item.className = cls;
  return item;
}
function action(label, handler, cls = 'file') {
  const item = node('button', label, cls);
  item.type = 'button';
  item.onclick = handler;
  return item;
}
function status() {
  const item = node('p', '', 'status');
  item.setAttribute('role', 'status');
  return item;
}
function form(panel, labels, title, handle) {
  const item = node('form');
  const inputs = labels.map(label => {
    const wrapper = node('label', label);
    const input = node('input');
    input.type = 'text';
    input.required = true;
    input.maxLength = 100;
    input.autocomplete = 'off';
    input.spellcheck = false;
    wrapper.append(input);
    item.append(wrapper);
    return input;
  });
  const button = node('button', title);
  const output = status();
  item.append(button, output);
  item.onsubmit = event => {
    event.preventDefault();
    output.textContent = handle(inputs.map(input => input.value)) || '';
  };
  panel.append(item);
}
function panel(title, mailbox = false) {
  $('panel').hidden = false;
  $('window-title').textContent = title;
  const content = $('window-content');
  content.classList.toggle('mailbox', mailbox);
  content.replaceChildren();
  return content;
}
function focusPanel() {
  $('window-title').focus({ preventScroll: true });
  if (mobile.matches) $('panel').scrollIntoView({ block: 'start' });
}
const folders = ['Correo imperial', 'Papelera', 'Terminal', 'Logística', 'Archivo', 'Clasificados'];
function openFolder(name, focus = false) {
  active = name;
  for (const item of $('folders').children) {
    if (item.textContent === name) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  switch (name) {
    case 'Correo imperial': mailbox(); break;
    case 'Papelera':
      panel(name).append(action(records.trash[0], () => openRecord('trash')), node('p', 'Solicitudes canceladas · Sin copia recuperable', 'record')); break;
    case 'Terminal': terminal(); break;
    case 'Logística': logistics(); break;
    case 'Archivo': archive(); break;
    case 'Clasificados': classified(); break;
  }
  if (focus) focusPanel();
}
function mailbox() {
  const content = panel('Correo imperial', true);
  const layout = node('div', '', 'mail-layout');
  const inbox = node('nav', '', 'mail-inbox');
  inbox.setAttribute('aria-label', 'Bandeja de entrada');
  inbox.append(node('h2', 'Bandeja de entrada'));
  const reader = node('section', '', 'mail-reader');
  reader.append(node('p', 'Selecciona un mensaje.'));
  mail.forEach(([subject, messages, evidence]) => {
    const row = action('', () => {
      if (evidence) mark(evidence);
      for (const entry of inbox.querySelectorAll('button')) entry.removeAttribute('aria-current');
      row.setAttribute('aria-current', 'true');
      layout.dataset.reading = '';
      const back = action('← Bandeja de entrada', () => {
        delete layout.dataset.reading;
        row.focus();
      }, 'mail-back');
      const heading = node('h2', subject);
      heading.tabIndex = -1;
      reader.replaceChildren(back, heading);
      for (const [from, to, time, body] of messages) {
        const letter = node('article', '', 'mail-letter');
        letter.append(node('strong', from), node('p', 'Para ' + to + ' · ' + time, 'privacy'), node('p', body));
        reader.append(letter);
      }
      heading.focus();
    }, 'mail-row');
    const latest = messages.at(-1);
    row.setAttribute('aria-label', subject);
    row.append(node('small', latest[0] + ' · ' + latest[2]), node('span', subject));
    inbox.append(row);
  });
  layout.append(inbox, reader);
  content.append(layout);
}
function openRecord(id) {
  const [title, body] = records[id];
  mark(id);
  const content = panel(title);
  const revision = ['r01', 'r02', 'r03'].includes(id);
  content.append(node('p', body, 'record'), revision
    ? action('← Historial de revisiones', showHistory)
    : action('← ' + active, () => openFolder(active, true)));
  focusPanel();
}
function logistics() {
  const content = panel('Logística');
  if (stage() >= 1) {
    for (const id of ['barriers', 'route']) content.append(action(records[id][0], () => openRecord(id)));
  } else content.append(node('p', 'Los registros de circulación requieren una referencia de salida.'));
  content.append(node('p', 'Cuadrante de mantenimiento · Solo lectura', 'record'));
}
function archive() {
  const content = panel('Archivo');
  if (stage() >= 2) content.append(action(records.history[0], showHistory));
  if (stage() >= 3) content.append(action('Buscar acuse de recepción', () => {
    const search = panel('Archivo de recepciones');
    form(search, ['Referencia del acuse'], 'Buscar', ([reference]) => {
      if (normalize(reference) !== 'AC-41') return 'No se encuentra esa referencia.';
      openRecord('receipt');
    });
    focusPanel();
  }));
  if (stage() < 2) content.append(node('p', 'El historial de transporte requiere una orden de circulación verificada.'));
}
function showHistory() {
  mark('history');
  const content = panel(records.history[0]);
  content.append(node('p', records.history[1], 'record'));
  for (const id of ['r01', 'r02', 'r03']) content.append(action(records[id][0], () => openRecord(id)));
  focusPanel();
}
function classified() {
  const content = panel('Clasificados');
  content.append(node('p', 'Compartimento especial · Acceso denegado', 'record'));
  const annex = action('Anexo de ingreso · Cifrado', () => {
    const unlock = panel('Anexo de ingreso · Cifrado');
    unlock.append(node('p', 'Verificación cruzada del acuse y del centro receptor.'));
    form(unlock, ['Acuse de recepción', 'Código del centro'], 'Descifrar', ([receipt, center]) => {
      if (normalize(receipt) !== 'AC-41' || normalize(center) !== 'C-17') return 'Los datos del acuse no coinciden.';
      mark('annex');
      classified();
      focusPanel();
    });
    focusPanel();
  });
  annex.disabled = stage() < reports.length;
  if (!state.seen.includes('annex')) {
    content.append(annex);
    return;
  }
  content.append(action('Cámara 02', showCamera), action(records.intake[0], () => openRecord('intake')));
  const send = action('Enviar anexo a Giax', () => {
    state.annexSent = true;
    save();
    updateGiax();
    classified();
  });
  send.disabled = state.annexSent;
  if (state.annexSent) content.append(node('p', 'Anexo enviado. Orden de purga recibida.'));
  else content.append(send);
}
function showCamera() {
  const content = panel('Cámara 02');
  const figure = node('figure');
  const photo = node('img', '', 'capture');
  photo.alt = 'Grabación nocturna de una sala subterránea con dos camillas. En la primera, un cuerpo cubierto conectado a un monitor. En la segunda, el Sujeto 08, tumbado bajo una sábana.';
  const caption = node('figcaption', 'Archivo de vigilancia · Fotograma recuperado');
  photo.onload = () => mark('camera');
  photo.onerror = () => { caption.textContent = 'No se pudo cargar el fotograma. Vuelve a abrir la cámara.'; };
  photo.src = 'assets/camara-02.png';
  figure.append(photo, caption);
  content.append(figure, action('← Clasificados', () => openFolder('Clasificados', true)));
  focusPanel();
}
function terminal() {
  const content = panel('Terminal');
  content.append(node('p', 'WELDOR OS // CONSOLA\nAYUDA · ESTADO · CONSULTAR [REFERENCIA] · PRUEBAS · PURGA', 'record'));
  const results = node('div');
  results.setAttribute('aria-live', 'polite');
  form(content, ['Comando'], 'Ejecutar', ([raw]) => {
    const cmd = normalize(raw);
    switch (cmd) {
      case 'AYUDA': return 'CONSULTAR abre los partes por referencia. PRUEBAS lista los registros recuperados. PURGA requiere una orden activa.';
      case 'ESTADO': return state.annexSent ? 'Orden de purga disponible.' : 'Conexión estable · Canal de Giax activo.';
      case 'PRUEBAS':
        results.replaceChildren(...state.seen.filter(id => records[id]).map(id => node('p', records[id][0], 'record')));
        return results.childElementCount ? '' : 'Aún no se han recuperado registros.';
      case 'CONSULTAR 014':        mark('closure');
        results.replaceChildren(node('p', records.closure[1], 'record'));
        return '';
      case 'CONSULTAR AC-41':        openRecord('receipt');
        return '';
      case 'PURGA':
        if (!state.annexSent) return 'No hay una orden de purga activa.';
        results.replaceChildren(node('p', 'La purga cerrará la sesión del terminal. ¿Confirmar?'),
          action('Confirmar purga', finish), action('Cancelar', () => results.replaceChildren()));
        return '';
      default: return 'Comando no reconocido. Escribe AYUDA.';
    }
  });
  content.append(results);
}
function updateGiax() {
  const thread = [intro];
  if (state.logged) thread.push(assignment);
  for (const report of reports.slice(0, stage())) thread.push(report.reply);
  if (state.annexSent) thread.push(annexReply);
  $('giax-message').textContent = thread.at(-1);
  $('history').hidden = thread.length < 2;
  $('giax-history').replaceChildren(...thread.slice(0, -1).reverse().map(message => node('p', message)));
  const dispatch = $('dispatch');
  dispatch.replaceChildren();
  if (!state.logged || !reports[stage()]) return;
  const report = reports[stage()];
  form(dispatch, report.fields, 'Enviar a Giax', values => {    if (!matchesReport(stage(), values)) return 'Los datos no coinciden. Revisa las pruebas.';
    state.reports.push(values.map(normalize));
    save();
    updateGiax();
    openFolder(active);
    sync();
  });
}
function enter() {
  $('access').hidden = true;
  $('desktop').hidden = false;
  $('lock-session').hidden = false;
  updateGiax();
}
function closePanel() {
  if ($('panel').hidden) return;
  $('panel').hidden = true;
  const shortcut = $('folders').querySelector('[aria-current]');
  shortcut?.removeAttribute('aria-current');
  shortcut?.focus();
}
$('close-window').onclick = closePanel;
$('panel').addEventListener('keydown', event => { if (event.key === 'Escape') closePanel(); });
$('lock-session').onclick = () => {
  closePanel();
  state.logged = false;
  save();
  $('desktop').hidden = true;
  $('lock-session').hidden = true;
  $('access').hidden = false;
  $('key').value = '';
  $('login-status').textContent = '';
  updateGiax();
  $('key').focus();
};
$('login').onsubmit = event => {
  event.preventDefault();
  state.started = true;
  if (!matchesAccess()) {
    $('login-status').textContent = 'Clave incorrecta.';
    save();
    sync();
    return;
  }
  state.logged = true;
  save();
  sync();
  enter();
};
function matchesAccess() { return normalize($('key').value) === accessKey; }

async function api(actionName, data) {
  const response = await fetch('/api/campaign', data ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: actionName, id: state.id, ...data })
  } : { cache: 'no-store' });
  if (!response.ok) throw new Error('Canal no disponible');
  return response.json();
}
function updateCounts(counts) {
  if (!counts || !Number.isInteger(counts.attempts) || !Number.isInteger(counts.completed)) return;
  $('counts').textContent = counts.attempts + ' intentos iniciados · ' + counts.completed + ' operaciones completadas';
  $('counts').hidden = false;
}
function sync() {
  if (preview || !state.started) return Promise.resolve(false);
  syncPending = true;
  if (syncTask) return syncTask;
  syncTask = (async () => {
    let success = false;
    while (syncPending) {
      syncPending = false;
      try {
        const result = await api('progress', { access: state.logged || stage() ? accessKey : '', reports: state.reports, purged: Boolean(state.purgedAt), annex: state.annexSent });
        updateCounts(result.counts);
        success = true;
      } catch { success = false; }
    }
    return success;
  })().finally(() => { syncTask = null; });
  return syncTask;
}
async function refresh() {
  if (preview) return;
  try {
    config = await api();
    updateCounts(config.counts);
    showSignup();
    if (state.purgedAt) renderTransmission();
  } catch {}
  if (state.started) sync();
}
function showSignup() {
  const privacy = /^https:\/\//.test(config.privacyUrl || '');
  $('signup').hidden = true;
  if (privacy) $('privacy-link').href = config.privacyUrl;
}
async function finish() {
  if (!state.annexSent || state.purgedAt) return;
  state.purgedAt ??= Date.now();
  save();
  sync();
  renderTransmission();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && document.body.animate) {
    document.documentElement.style.background = 'black';
    document.body.inert = true;
    const shutdown = document.body.animate([
      { clipPath: 'inset(0)', opacity: 1 },
      { clipPath: 'inset(49.8% 0)', opacity: .9, offset: .62 },
      { clipPath: 'inset(49.8% 50%)', opacity: 0 }
    ], { duration: 850, easing: 'ease-in', fill: 'forwards' });
    await shutdown.finished.catch(() => {});
    shutdown.cancel();
    document.body.inert = false;
    document.body.animate([{opacity:0},{opacity:1}], {delay:850,duration:1100,fill:'backwards'});
    const items = $('transmission').children;
    Array.from(items).forEach((item, i) => {
      item.animate([{opacity:0},{opacity:1}], {
        delay: [2200, 2850, 3250, 3500, 4000][i], duration: 1200, fill:'backwards'
      });
    });
    const buy = items[4];
    buy.inert = true;
    setTimeout(() => { buy.inert = false; }, 4150);
  }
  showEnding(true);
}
function showEnding(focus = false) {
  document.body.style.background = 'radial-gradient(ellipse at center, #211116, #050506 75%)';
  document.querySelectorAll('.topbar,.footer').forEach(bar => bar.hidden = true);
  $('ending').style.cssText = 'max-width:960px;margin:auto;text-align:center;background:none;border:0;padding:1rem 0';
  $('end-heading').style.cssText = 'margin:.5rem 0;font-size:1.35rem;outline:none';
  $('workstation').hidden = true;
  $('lock-session').hidden = true;
  $('ending').hidden = false;
  $('preview-note').hidden = !preview;
  showSignup();
  renderTransmission();
  if (focus) {
    window.scrollTo(0,0);
    $('end-heading').focus({preventScroll:true});
  }
}
function renderTransmission() {
  const transmission = $('transmission');
  if (transmission.childElementCount) return;
  const photo = new Image(1536,1024);
  photo.alt = 'Edición física de El hombre que nunca existió';
  photo.style.cssText = 'width:100%;height:auto;display:block;border-radius:4px;grid-row:1 / 5';
  photo.onerror = () => { photo.hidden = true; transmission.style.display = 'block'; };
  photo.src = 'https://cgimeno.com/36F33CC4-3CDE-4F85-9DC0-341E56413C2D.png';
  transmission.style.cssText = 'display:grid;align-items:center;justify-items:center;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:1rem 2rem;margin:2rem auto 0';
  countdownNode = undefined;
  const title = node('h2', 'Réquiem de Fuego y Neón');
  title.style.cssText = 'margin:0;font-family:Georgia,serif;font-size:clamp(2rem,5vw,3.5rem);line-height:1.1;color:white';
  const subtitle = node('p', 'El hombre que nunca existió');
  subtitle.style.cssText = 'margin:0;font-family:Georgia,serif;font-size:clamp(1.2rem,3vw,2rem)';
  const link = node('a', 'Comprar en Amazon');
  link.href = 'https://www.amazon.es/dp/B0HVX88QZX';
  link.style.cssText = 'display:inline-block;background:#a71925;color:white;padding:1rem 2rem;text-decoration:none;font-weight:bold;margin:1rem 0';
  const author = node('p','C. Gimeno');
  author.style.margin = '0';
  transmission.replaceChildren(photo, title, subtitle, author, link);
}
function tick() {
  if (!countdownNode) return;
  const limit = preview ? state.purgedAt + 3 * 86400000 : Date.parse(config.launchAt);
  const minutes = Math.ceil((limit - Date.now()) / 60000);
  if (minutes <= 0) { renderTransmission(); refresh(); return; }
  countdownNode.textContent = Math.floor(minutes / 1440) + ' DÍAS · ' + String(Math.floor(minutes / 60) % 24).padStart(2, '0') + ' HORAS · ' + String(minutes % 60).padStart(2, '0') + ' MIN';
}
$('signup').onsubmit = async event => {
  event.preventDefault();
  const button = $('signup').querySelector('button');
  button.disabled = true;
  try {
    await sync();
    await api('subscribe', { email: $('email').value, consent: $('consent').checked });
    state.subscribed = true;
    save();
    $('signup').hidden = true;
    $('ending').append(node('p', 'Solicitud recibida. Te avisaremos al abrirse la transmisión.', 'status'));
  } catch {
    $('signup-status').textContent = 'No se ha guardado el correo. Vuelve a intentarlo.';
    button.disabled = false;
  }
};
const icons = ['mail', 'trash', 'terminal', 'folder', 'folder', 'locked'];
folders.forEach((name, index) => {
  const shortcut = action('', () => openFolder(name, true), 'shortcut');
  const icon = node('span', '', 'shortcut-icon icon-' + icons[index]);
  icon.setAttribute('aria-hidden', 'true');
  shortcut.append(icon, node('span', name));
  $('folders').append(shortcut);
});
const timeFormat = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
function updateClock() {
  $('clock').textContent = timeFormat.format(new Date());
}
updateClock();
setInterval(updateClock, 15000);
updateGiax();
if (state.purgedAt) showEnding();
else if (state.logged) enter();
refresh();
setInterval(tick, 1000);
setInterval(refresh, 45000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
