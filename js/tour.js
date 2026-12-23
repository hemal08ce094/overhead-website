// One phone whose screen changes with the chosen feature.
const screen = document.querySelector('#screen'), tabs = [...document.querySelectorAll('.tabs button')];
tabs.forEach(b => { b.onclick = () => { tabs.forEach(t => t.setAttribute('aria-pressed', t === b)); screen.src = `img/app-${b.dataset.s}.webp`; screen.alt = b.dataset.a; }; });
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); tabs.forEach(t => { new Image().src = `img/app-${t.dataset.s}.webp`; }); } }, { rootMargin: '600px' }).observe(screen);
