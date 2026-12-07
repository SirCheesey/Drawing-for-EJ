// Tiny shared context so modules can reach the Pixi app and screen switcher.
export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];
export const ctx = { app: null, scr: 'home', modal: null, show: () => {}, W: 1, H: 1 };
