// Asks the browser itself. In a form with a field called "id" or "children" the page answers instead, by accident or on purpose.
const get = (P, k) => { const f = Object.getOwnPropertyDescriptor(P, k).get; return e => f.call(e); }, run = (P, k) => { const f = P[k]; return (e, ...x) => f.apply(e, x); };
export const kind = get(Node.prototype, 'nodeType'), tag = get(Element.prototype, 'localName'), up = get(Node.prototype, 'parentElement'), kids = get(Element.prototype, 'children'), rect = run(Element.prototype, 'getBoundingClientRect');
const read = run(Element.prototype, 'getAttribute'); export const attr = (e, k) => read(e, k) ?? '';
export const classes = e => attr(e, 'class').split(/\s+/).filter(Boolean), within = run(Element.prototype, 'querySelectorAll'), all = run(Document.prototype, 'querySelectorAll');
export const sheets = get(Document.prototype, 'adoptedStyleSheets'), top = get(Document.prototype, 'documentElement'), body = get(Document.prototype, 'body');
// Only a form can do this to its own names.
export const form = e => e instanceof HTMLFormElement;
