import { initializeFooterFancybox } from './footer-fancybox.js';
import { initializeMain } from './main.js';

document.addEventListener(
  'DOMContentLoaded',
  () => {
    initializeMain();
    initializeFooterFancybox();
  },
  { once: true },
);
