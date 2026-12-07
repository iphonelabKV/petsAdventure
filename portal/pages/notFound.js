import { h } from '../components/dom.js';

export function render(main) {
  main.append(h('section', { class: 'container section', style: { textAlign: 'center' } },
    h('img', { src: '/portal/img/ui/flag.webp', alt: '', width: 96, height: 96, style: { width: '96px', height: 'auto' } }),
    h('h1', null, 'Este camino no existe'),
    h('p', null, 'La página que buscás no está en Pataria (o cambió de lugar).'),
    h('p', { class: 'btn-row', style: { justifyContent: 'center' } },
      h('a', { class: 'btn btn--gold', href: '/' }, 'Volver al inicio'),
      h('a', { class: 'btn', href: '/jugar/' }, 'Jugar'))));
}
