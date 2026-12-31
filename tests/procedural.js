// Applies adblock-rs procedural actions in the page, for the operators this
// list uses. Brave runs its own implementation; an operator missing here fails
// the test instead of passing silently.
export function applyProcedural(actions) {
  const text = (arg) => {
    const m = arg.match(/^\/(.*)\/([a-z]*)$/);
    return m ? new RegExp(m[1], m[2]) : { test: (s) => s.includes(arg) };
  };
  const steps = {
    'css-selector': (nodes, arg) =>
      nodes ? nodes.flatMap((n) => [...n.querySelectorAll(arg)]) : [...document.querySelectorAll(arg)],
    'has-text': (nodes, arg) => nodes.filter((n) => text(arg).test(n.textContent)),
    // Like uBlock: matched against path plus query string.
    'matches-path': (nodes, arg) => (text(arg).test(location.pathname + location.search) ? nodes : []),
    upward: (nodes, arg) =>
      nodes
        .map((n) => (/^\d+$/.test(arg) ? [...Array(+arg)].reduce((e) => e?.parentElement, n) : n.parentElement?.closest(arg)))
        .filter(Boolean),
  };
  for (const json of actions) {
    const { selector, action } = JSON.parse(json);
    // A plain selector with :style() becomes a stylesheet rule, as in Brave,
    // so it can style pseudo-elements and elements added later.
    if (action?.type === 'style' && selector.length === 1 && selector[0].type === 'css-selector') {
      const style = document.createElement('style');
      style.textContent = `${selector[0].arg} { ${action.arg} }`;
      document.head.append(style);
      continue;
    }
    let nodes = null;
    for (const { type, arg } of selector) {
      if (!steps[type]) throw new Error(`procedural operator not emulated: ${type}`);
      nodes = steps[type](nodes, arg);
    }
    for (const n of new Set(nodes)) {
      if (!action) n.style.setProperty('display', 'none', 'important');
      else if (action.type === 'remove') n.remove();
      else if (action.type === 'style') n.setAttribute('style', `${n.getAttribute('style') ?? ''};${action.arg}`);
      else throw new Error(`procedural action not emulated: ${action.type}`);
    }
  }
}
