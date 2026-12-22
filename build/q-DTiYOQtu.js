import{_ as i}from"./q-BKZ00VYc.js";import{d as _,E as p,F as r}from"./q-DcufG71d.js";import{u as g}from"./q-DlJAj3-9.js";function d(){const t=_(new Map),s=p(),a=_([]);return{getAllItems$:r(()=>i(()=>import("./q-6QQmFL5d.js").then(e=>e.u),[]),"s_Lm6XgAzqfcc",[t]),getAndSetTabIndexItem$:r(()=>i(()=>import("./q-6QQmFL5d.js").then(e=>e.a),[]),"s_AM2JeSgi77U",[t]),registerItem$:r(()=>i(()=>import("./q-6QQmFL5d.js").then(e=>e.b),[]),"s_6WSdi2VGWkE",[t]),rootId:s,itemsCSR:a}}function $(t){const{multiple:s=!1,value:a,onChange$:l,"bind:value":m}=t,n=g(m,a),e=d(),u=r(()=>i(()=>import("./q-CvzlqyKE.js").then(o=>o.b),[]),"s_oKuap4fkOYE",[l,n]);return{multiple:s,pressedValuesSig:n,activateItem$:r(()=>i(()=>import("./q-CvzlqyKE.js").then(o=>o.u),[]),"s_RsP8oLvETcg",[u,n]),deActivateItem$:r(()=>i(()=>import("./q-CvzlqyKE.js").then(o=>o.a),[]),"s_r3NHFPfybNE",[u,n]),getAllItems$:e.getAllItems$,getAndSetTabIndexItem$:e.getAndSetTabIndexItem$,registerItem$:e.registerItem$,rootId:e.rootId,itemsCSR:e.itemsCSR}}function v(t){const{multiple:s=!0,"bind:value":a,value:l,onChange$:m}=t,n=g(a,l||[]),e=d(),u=r(()=>i(()=>import("./q-DU02L6WO.js").then(o=>o.b),[]),"s_obH38hK9UDo",[m,n]);return{multiple:s,pressedValuesSig:n,activateItem$:r(()=>i(()=>import("./q-DU02L6WO.js").then(o=>o.u),[]),"s_Bwp35EUgxr0",[u,n]),deActivateItem$:r(()=>i(()=>import("./q-DU02L6WO.js").then(o=>o.a),[]),"s_0cjs2KZTga0",[u,n]),getAllItems$:e.getAllItems$,getAndSetTabIndexItem$:e.getAndSetTabIndexItem$,registerItem$:e.registerItem$,rootId:e.rootId,itemsCSR:e.itemsCSR}}function A(t){return t.multiple===void 0||t.multiple===!1}function R(t){return A(t)?$(t):v(t)}const f=`@layer qui-togglegroup-root {
  [data-qui-togglegroup-root] {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  [data-qui-togglegroup-root][data-orientation='horizontal'] {
    flex-direction: row;
  }

  [data-qui-togglegroup-root][data-orientation='vertical'] {
    flex-direction: column;
  }
}
`;export{f as s,R as u};
