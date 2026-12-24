document.documentElement.classList.add('js');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===== Mobile navigation ===== */
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

function closeMenu() {
    hamburger.classList.remove('active');
    navMenu.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
}

hamburger.addEventListener('click', () => {
    const open = navMenu.classList.toggle('active');
    hamburger.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', closeMenu));

/* ===== Smooth scrolling for every # link (nav, buttons, chat bubbles) ===== */
document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.getAttribute('href') === '#') { e.preventDefault(); return; }   // project links with no URL yet
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const navH = document.querySelector('.navbar').offsetHeight;
    const top = link.getAttribute('href') === '#home' ? 0 : target.getBoundingClientRect().top + window.scrollY - navH;
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', link.getAttribute('href'));
});

/* ===== Navbar border + active link on scroll ===== */
const navbar = document.querySelector('.navbar');
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

function onScroll() {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = '';
    sections.forEach(s => { if (y >= s.offsetTop) current = s.id; });
    navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + current));
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ===== Reveal sections as they scroll into view ===== */
const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        // Stagger cards that sit side by side
        const siblings = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
        el.style.transitionDelay = Math.min(siblings.indexOf(el), 5) * 80 + 'ms';
        el.classList.add('visible');
        revealObserver.unobserve(el);
    });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ===== iMessage chat ===== */
const chat = document.getElementById('chat');
const repliesEl = document.getElementById('replies');

const now = new Date();
document.getElementById('chat-clock').textContent =
    now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const opening = [
    'Hey! Thanks for stopping by.',
    "I'm Erta. Tap a question below and I'll take you there."
];

const topics = [
    { id: 'who', label: 'Who are you?', replies: [
        { text: "I'm a third-year Honours CS student at Western, graduating April 2028. Bilingual too, je parle français!" },
        { jump: 'More about me', href: '#about' }
    ]},
    { id: 'built', label: 'What have you built?', replies: [
        { text: 'Well, most recently I built DODGE-1! It\'s a satellite flight computer on a Raspberry Pi that spots an incoming "asteroid" (okay, a ping-pong ball) and dodges it in a 3D simulation.' },
        { text: 'Before that, a Chrome extension that flags fake Amazon reviews. Plus LeakSight, a journalling app, an AI closet and more.' },
        { jump: 'See my projects', href: '#projects' }
    ]},
    { id: 'exp', label: 'Experience?', replies: [
        { text: 'I interned at Dilka Immigration Services and led internals at Western AI.' },
        { jump: 'See my experience', href: '#leadership' }
    ]},
    { id: 'matcha', label: 'Make me a matcha', replies: [
        { text: 'Okay but how do YOU take it? Hot or iced?' },
        { jump: 'Build your matcha', href: '#matcha' }
    ]},
    { id: 'book', label: 'What are you reading?', replies: [
        { text: 'I pick a book every month. Here is this one.' },
        { jump: 'Book of the month', href: '#book' }
    ]},
    { id: 'cv', label: 'Resume?', replies: [
        { text: 'Of course!' },
        { jump: 'Go to my resume', href: '#resume' }
    ]},
    { id: 'talk', label: "Let's talk", replies: [
        { text: "Yay! I'd love to hear from you." },
        { jump: 'Contact me', href: '#contact' }
    ]}
];

let asked = [];
let busy = false;
let timers = [];

function scrollChat() {
    chat.scrollTop = chat.scrollHeight;
}

function addBubble(side, text) {
    const row = document.createElement('div');
    row.className = 'msg ' + side;
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = text;
    row.appendChild(bubble);
    chat.appendChild(row);
    return row;
}

function addJump(label, href) {
    const row = document.createElement('div');
    row.className = 'msg them';
    const a = document.createElement('a');
    a.className = 'jump-bubble';
    a.href = href;
    a.innerHTML = '<span></span><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
    a.querySelector('span').textContent = label;
    row.appendChild(a);
    chat.appendChild(row);
}

function showTyping(on) {
    let t = chat.querySelector('.typing');
    if (on && !t) {
        t = document.createElement('div');
        t.className = 'typing';
        t.setAttribute('aria-label', 'Erta is typing');
        t.innerHTML = '<span></span><span></span><span></span>';
        chat.appendChild(t);
    } else if (!on && t) {
        t.remove();
    }
    scrollChat();
}

function renderReplies() {
    repliesEl.innerHTML = '';
    if (busy) return;
    const left = topics.filter(t => !asked.includes(t.id));
    left.forEach(t => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'reply-chip';
        b.textContent = t.label;
        b.addEventListener('click', () => send(t));
        repliesEl.appendChild(b);
    });
    if (left.length === 0) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'reply-chip muted';
        b.textContent = 'Start over';
        b.addEventListener('click', resetChat);
        repliesEl.appendChild(b);
    }
}

function send(topic) {
    if (busy) return;
    busy = true;
    asked.push(topic.id);
    chat.querySelectorAll('.delivered').forEach(d => d.remove());

    const row = addBubble('me', topic.label);
    const delivered = document.createElement('div');
    delivered.className = 'delivered';
    delivered.textContent = 'Delivered';
    row.appendChild(delivered);

    renderReplies();
    showTyping(true);

    const delay = reduceMotion ? 300 : 850;
    topic.replies.forEach((r, i) => {
        timers.push(setTimeout(() => {
            showTyping(false);
            if (r.jump) addJump(r.jump, r.href);
            else addBubble('them', r.text);
            const last = i === topic.replies.length - 1;
            if (last) {
                busy = false;
                renderReplies();
            } else {
                showTyping(true);
            }
            scrollChat();
        }, delay * (i + 1)));
    });
}

function resetChat() {
    timers.forEach(clearTimeout);
    timers = [];
    asked = [];
    busy = false;
    chat.querySelectorAll('.msg, .typing').forEach(n => n.remove());
    opening.forEach(t => addBubble('them', t));
    renderReplies();
    scrollChat();
}

resetChat();

/* ===== Matcha game ===== */
const MAX = 4;
const UNIT = 10.5;   // % of the cup per scoop or splash
const FRESH = { iced: true, ice: 3, matcha: 2, milk: 3, flavour: 'plain' };
const EMPTY = { iced: true, ice: 0, matcha: 0, milk: 0, flavour: 'plain' };
const FLAVOURS = {
    plain: { label: 'Plain', rgb: [255, 255, 255] },
    vanilla: { label: 'Vanilla', rgb: [240, 214, 150] },
    strawberry: { label: 'Strawberry', rgb: [232, 106, 124] },
    honey: { label: 'Honey', rgb: [224, 155, 45] }
};
const TEA = [123, 160, 91];
const MILK = [243, 235, 221];

/* Customers: each "wants" line is shown on the ticket and checked after whisking */
const ORDERS = [
    { who: 'The 8 a.m. lecture', says: '"I need to be awake. Now."', wants: [
        ['Hot', d => !d.iced], ['At least 3 scoops of matcha', d => d.matcha >= 3], ['Just 1 splash of milk', d => d.milk === 1]] },
    { who: 'The sweet tooth', says: '"Make it pink. Make it pretty."', wants: [
        ['Iced', d => d.iced], ['Strawberry', d => d.flavour === 'strawberry'], ['More milk than matcha', d => d.matcha > 0 && d.milk > d.matcha]] },
    { who: 'The purist', says: '"Matcha. That is the whole order."', wants: [
        ['Hot', d => !d.iced], ['2 scoops of matcha', d => d.matcha === 2], ['No milk, no flavour', d => !d.milk && d.flavour === 'plain']] },
    { who: 'The patio regular', says: '"It is boiling out there."', wants: [
        ['Iced, with all 4 ice cubes', d => d.iced && d.ice === 4], ['Equal matcha and milk', d => d.matcha > 0 && d.matcha === d.milk], ['Vanilla', d => d.flavour === 'vanilla']] },
    { who: 'The library all-nighter', says: '"Something cozy, but it has to work."', wants: [
        ['Hot', d => !d.iced], ['Honey', d => d.flavour === 'honey'], ['4 scoops of matcha', d => d.matcha === 4], ['At least 2 splashes of milk', d => d.milk >= 2]] },
    { who: 'The first-timer', says: '"I have never tried it. Go easy on me."', wants: [
        ['Iced, 1 or 2 ice cubes', d => d.iced && d.ice >= 1 && d.ice <= 2], ['1 scoop of matcha', d => d.matcha === 1], ['At least 3 splashes of milk', d => d.milk >= 3], ['Any flavour but plain', d => d.flavour !== 'plain']] }
];

const $ = id => document.getElementById(id);
const stage = $('cup-stage');
const whiskBtn = $('whisk-btn');
const orderBtn = $('order-btn');
const tempButtons = document.querySelectorAll('.segmented button');
const rowsUI = {};
const drink = { ...FRESH };
let phase = 'build';   // build, whisking, done
let whiskTimer;
let order = null;
let streak = 0;

/* Any change to the drink means it needs whisking again */
function changeDrink(changes) {
    clearTimeout(whiskTimer);
    phase = 'build';
    Object.assign(drink, changes);
    renderMatcha();
}

[['ice', 'Ice'], ['matcha', 'Matcha'], ['milk', 'Milk']].forEach(([key, name]) => {
    const row = document.createElement('div');
    row.className = 'ingredient';
    row.innerHTML = `
        <span>${name}</span>
        <div class="counter">
            <button type="button" class="ctr" aria-label="Remove ${name.toLowerCase()}">−</button>
            <output aria-live="polite"></output>
            <button type="button" class="ctr" aria-label="Add ${name.toLowerCase()}">+</button>
        </div>`;
    const [minus, plus] = row.querySelectorAll('button');
    minus.addEventListener('click', () => changeDrink({ [key]: drink[key] - 1 }));
    plus.addEventListener('click', () => changeDrink({ [key]: drink[key] + 1 }));
    rowsUI[key] = { row, minus, plus, out: row.querySelector('output') };
    $('ingredients').appendChild(row);
});

Object.entries(FLAVOURS).forEach(([key, f]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'flavour';
    b.dataset.flavour = key;
    b.textContent = f.label;
    b.style.setProperty('--dot', `rgb(${f.rgb})`);
    b.addEventListener('click', () => changeDrink({ flavour: key }));
    $('flavours').appendChild(b);
});

function drinkName(d) {
    const temp = d.iced ? 'Iced' : 'Hot';
    const flavour = d.flavour === 'plain' ? '' : d.flavour + ' ';
    if (!d.matcha && !d.milk) return d.flavour === 'plain' ? 'An empty cup' : `Just ${d.flavour}`;
    if (!d.matcha) return `${temp} ${flavour}milk`;
    return `${temp} ${flavour}${d.milk ? 'matcha latte' : 'matcha'}`;
}

function verdictFor(d) {
    if (!d.matcha) return 'Lovely, but you forgot the matcha.';
    if (d.matcha === MAX && !d.milk) return 'Straight to the point. See you at 3 a.m.';
    if (!d.milk) return 'A purist. Respect.';
    if (d.matcha > d.milk) return 'Bold and grassy. You take this seriously.';
    if (d.flavour === 'strawberry') return 'Pink, green and extremely photogenic.';
    if (d.flavour === 'honey') return 'Cozy. Best served with a good book.';
    if (d.flavour === 'vanilla') return 'Smooth and sweet. Hard to argue with that.';
    if (d.milk - d.matcha >= 2) return 'Creamy, gentle, basically a hug.';
    return 'Perfectly balanced. Cafe quality.';
}

function renderMatcha() {
    const done = phase === 'done';
    const hasFlavour = drink.flavour !== 'plain';
    const ice = drink.iced ? drink.ice : 0;
    const parts = { tea: drink.matcha * UNIT, milk: drink.milk * UNIT, syrup: hasFlavour ? 7 : 0 };
    const total = parts.tea + parts.milk + parts.syrup;

    Object.entries(rowsUI).forEach(([key, ui]) => {
        const off = key === 'ice' && !drink.iced;
        ui.row.classList.toggle('off', off);
        ui.out.textContent = off ? 0 : drink[key];
        ui.minus.disabled = off || drink[key] === 0;
        ui.plus.disabled = off || drink[key] === MAX;
    });
    tempButtons.forEach(b => {
        const on = (b.dataset.temp === 'iced') === drink.iced;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('.flavour').forEach(b => {
        const on = b.dataset.flavour === drink.flavour;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
    });

    /* Separate layers until whisked, then one blended colour */
    const colours = { tea: TEA, milk: MILK, syrup: FLAVOURS[drink.flavour].rgb };
    const weight = { tea: parts.tea * 3, milk: parts.milk, syrup: parts.syrup };   // matcha tints strongly
    const weights = weight.tea + weight.milk + weight.syrup || 1;
    const mixed = [0, 1, 2].map(i => Math.round(
        Object.keys(weight).reduce((sum, k) => sum + weight[k] * colours[k][i], 0) / weights));
    Object.keys(parts).forEach(k => {
        const el = $(k + '-layer');
        el.style.height = parts[k] + '%';
        el.style.backgroundColor = `rgb(${phase === 'build' ? colours[k] : mixed})`;
    });
    $('foam-layer').style.height = done && drink.matcha ? '5%' : '0';

    const cubes = $('cubes');
    while (cubes.children.length > ice) cubes.lastChild.remove();
    while (cubes.children.length < ice) {
        const cube = document.createElement('div');
        cube.className = 'cube';
        cubes.appendChild(cube);
    }
    cubes.style.bottom = `max(8px, calc(${total}% - 28px))`;

    stage.classList.toggle('hot', !drink.iced);
    stage.classList.toggle('whisking', phase === 'whisking');
    stage.classList.toggle('steaming', !drink.iced && total > 0);

    const name = drinkName(drink);
    $('cup').setAttribute('aria-label', name);
    whiskBtn.disabled = total === 0 || phase !== 'build';
    whiskBtn.textContent = phase === 'whisking' ? 'Whisking...' : done ? 'Whisked' : 'Whisk it';
    orderBtn.textContent = order ? 'Next order' : 'Take an order';

    /* Order ticket */
    $('ticket').hidden = !order;
    let served = false;
    if (order) {
        $('ticket-who').textContent = order.who;
        $('ticket-says').textContent = order.says;
        $('ticket-streak').textContent = streak ? `Streak: ${streak}` : '';
        $('ticket-list').replaceChildren(...order.wants.map(([label, test]) => {
            const li = document.createElement('li');
            li.textContent = label;
            if (done) {
                li.className = test(drink) ? 'ok' : 'miss';
                li.setAttribute('aria-label', `${label}: ${test(drink) ? 'correct' : 'not quite'}`);
            }
            return li;
        }));
        served = order.wants.every(([, test]) => test(drink));
    }

    $('drink-name').textContent = done && order ? (served ? 'Order up!' : 'Not quite') : name;
    $('verdict-text').textContent =
        phase === 'whisking' ? 'Zigzag, not circles.'
        : !done ? (total ? 'Whisk it when you are ready.' : 'Add some matcha to get started.')
        : !order ? verdictFor(drink)
        : served ? `${name}, exactly as asked.`
        : 'Check the ticket, tweak it and whisk again.';
}

tempButtons.forEach(b => b.addEventListener('click', () => changeDrink({ iced: b.dataset.temp === 'iced' })));

whiskBtn.addEventListener('click', () => {
    phase = 'whisking';
    renderMatcha();
    // On phones the cup sits below the buttons, so bring it into view
    const wrap = document.querySelector('.cup-wrap');
    if (wrap.getBoundingClientRect().bottom > window.innerHeight) {
        wrap.scrollIntoView({ block: 'end', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    whiskTimer = setTimeout(() => {
        phase = 'done';
        if (order && !order.scored) {
            const right = order.wants.every(([, test]) => test(drink));
            streak = right ? streak + 1 : 0;
            order.scored = right;   // a finished order only counts once
        }
        renderMatcha();
    }, reduceMotion ? 200 : 1500);
});

orderBtn.addEventListener('click', () => {
    if (order && !order.scored) streak = 0;   // skipping an order ends the streak
    const others = ORDERS.filter(o => !order || o.who !== order.who);
    order = { ...others[Math.floor(Math.random() * others.length)], scored: false };
    changeDrink({ ...EMPTY });
});

$('matcha-reset').addEventListener('click', () => {
    order = null;
    streak = 0;
    changeDrink({ ...FRESH });
});

renderMatcha();

/* ===== Small extras ===== */
document.getElementById('year').textContent = now.getFullYear();

/* ===== Email picker: choose Gmail / Outlook / Yahoo / default app / copy ===== */
(() => {
    const EMAIL = 'ertatema7@gmail.com';
    const to = encodeURIComponent(EMAIL);
    const options = [
        { label: 'Gmail', href: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}` },
        { label: 'Outlook', href: `https://outlook.live.com/mail/0/deeplink/compose?to=${to}` },
        { label: 'Yahoo Mail', href: `https://compose.mail.yahoo.com/?to=${to}` },
        { label: 'Default mail app', href: `mailto:${EMAIL}` },
    ];

    const menu = document.createElement('div');
    menu.className = 'email-menu';
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    menu.innerHTML = options.map(o =>
        `<a role="menuitem" href="${o.href}"${o.href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${o.label}</a>`
    ).join('') + `<button type="button" role="menuitem" class="email-copy">Copy address</button>`;
    document.body.appendChild(menu);

    const copyBtn = menu.querySelector('.email-copy');
    let opener = null;

    function close() {
        if (menu.hidden) return;
        menu.hidden = true;
        opener?.setAttribute('aria-expanded', 'false');
        opener = null;
    }

    function open(link) {
        opener = link;
        link.setAttribute('aria-expanded', 'true');
        copyBtn.textContent = 'Copy address';
        menu.hidden = false;
        const r = link.getBoundingClientRect();
        const w = menu.offsetWidth;
        const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
        const below = r.bottom + 8 + menu.offsetHeight < window.innerHeight;
        const top = below ? r.bottom + 8 : r.top - menu.offsetHeight - 8;
        menu.style.left = `${left + window.scrollX}px`;
        menu.style.top = `${top + window.scrollY}px`;
        menu.querySelector('a').focus();
    }

    document.querySelectorAll('.email-link').forEach(link => {
        link.setAttribute('aria-haspopup', 'menu');
        link.setAttribute('aria-expanded', 'false');
        link.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            opener === link ? close() : (close(), open(link));
        });
    });

    menu.addEventListener('click', e => {
        if (e.target === copyBtn) {
            navigator.clipboard?.writeText(EMAIL).then(
                () => { copyBtn.textContent = 'Copied!'; setTimeout(close, 900); },
                () => { copyBtn.textContent = EMAIL; }
            ) ?? (copyBtn.textContent = EMAIL);
            e.stopPropagation();
            return;
        }
        if (e.target.closest('a')) close();
    });

    document.addEventListener('click', e => { if (!menu.contains(e.target)) close(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !menu.hidden) { const o = opener; close(); o?.focus(); }
    });
    window.addEventListener('resize', close);
})();

/* ===== Skills: shade each card's tags light → dark in that card's colour ===== */
(() => {
    const hex = h => { h = h.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const lum = rgb => {
        const [r, g, b] = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
        return .2126 * r + .7152 * g + .0722 * b;
    };
    const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

    document.querySelectorAll('.skill-category').forEach(card => {
        const cs = getComputedStyle(card);
        const light = hex(cs.getPropertyValue('--c-tag'));
        const mid = hex(cs.getPropertyValue('--c'));
        const dark = hex(cs.getPropertyValue('--c-ink'));
        const white = [255, 255, 255];
        const deep = mix(dark, [0, 0, 0], .6);   // extra-dark text for mid-tone tags
        const pickText = bg => {
            const opts = [dark, white, deep];
            return opts.find(o => contrast(bg, o) >= 4.5) || opts.reduce((a, b) => contrast(bg, a) >= contrast(bg, b) ? a : b);
        };
        const tags = card.querySelectorAll('.skill-tags span');
        const n = tags.length;
        tags.forEach((tag, i) => {
            const t = n > 1 ? i / (n - 1) : 0;
            const bg = t <= .5 ? mix(light, mid, t * 2) : mix(mid, dark, (t - .5) * 2);
            tag.style.background = `rgb(${bg})`;
            tag.style.color = `rgb(${pickText(bg)})`;
        });
    });
})();
