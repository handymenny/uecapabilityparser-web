function a(t){const o=t.cloneNode(!0);return o.querySelectorAll("[aria-hidden], [popover]").forEach(e=>e.remove()),o.querySelectorAll("div, tr, br").forEach(e=>e.after(`
`)),o.querySelectorAll("th, td").forEach(e=>e.after("	")),(o.textContent??"").replace(/\s*\n\s*/g,`
`).trim()}const p=t=>/^[=+@-]./.test(t)?`'${t}`:t,m=t=>[...t.cells].map(o=>p(a(o).replace(/\s+/g," "))).join("	");function l(t){const o=e=>/[\t"\r\n]/.test(e)?`"${e.replace(/"/g,'""')}"`:e;return t.map(e=>e.map(p).map(o).join("	")).join(`
`)}function i(t,o,e){const n=(r="")=>r.replace(/<[^>]*>/g,"").trim(),c=t.map((r,s)=>({title:r,cells:o[s]})).filter(({cells:r})=>r.some(Boolean));return l([c.map(r=>r.title),...e.map(r=>c.map(({cells:s})=>n(s[r])))])}function u(t){const[,...o]=t.querySelectorAll("summary, table, details > span");return o.filter(e=>!e.parentElement.closest("table")).map(e=>e instanceof HTMLTableElement?l([...e.rows].map(n=>[...n.cells].map(a))):l([[a(e)]])).join(`
`)}export{i as a,a as c,m as r,u as s};
