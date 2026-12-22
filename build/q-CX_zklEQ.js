import{_ as i}from"./q-BKZ00VYc.js";import{d as a,J as q,F as e}from"./q-DcufG71d.js";function b(t){const u=a(),r=a({x:0,y:0,z:0}),o=a(null),v=a(!1),g=a(!1),s=a(!0),f=a();q(e(()=>i(()=>import("./q-Cx1CPiTE.js").then(n=>n.e),[]),"s_pYxtqSdjTvM",[t]));const l={vertical:{size:"height",scroll:"scrollHeight",client:"clientHeight",direction:"y",pagePosition:"pageY",clientPosition:"clientY"},horizontal:{size:"width",scroll:"scrollWidth",client:"clientWidth",direction:"x",pagePosition:"pageX",clientPosition:"clientX"}},{direction:_,scroll:d,client:c,size:m}=l[t.orientationSig.value],p=e(()=>i(()=>import("./q-Cx1CPiTE.js").then(n=>n.c),[]),"s_z6awyvsPsfk",[t,_,r]),w=e(()=>i(()=>import("./q-Cx1CPiTE.js").then(n=>n.a),[]),"s_63EGqAyH1zg",[o,c,t,d]),h=e(()=>i(()=>import("./q-Cx1CPiTE.js").then(n=>n.d),[]),"s_hxDb3GSo4W4",[t,f,s]);return{startPosSig:u,transformSig:r,boundariesSig:o,isMouseDownSig:v,isTouchDeviceSig:g,isInitialTransitionSig:s,setTransform:p,setBoundaries:w,setTransition:h,setInitialSlidePos:e(()=>i(()=>import("./q-Cx1CPiTE.js").then(n=>n.b),[]),"s_Ueb7JyAG0Eg",[t,p,h,r]),orientationProps:l,getSlidePosition:e(()=>i(()=>import("./q-Cx1CPiTE.js").then(n=>n.u),[]),"s_1208l4o9iVQ",[c,t,d,m])}}const E=`@layer qwik-ui {
  [data-qui-carousel-viewport] {
    overflow: hidden;
  }

  [data-qui-carousel-scroller] {
    transform: var(--transform);
    will-change: transform;
    transition: 0.3s transform ease-out;

    display: flex;
    gap: var(--gap);
    flex-direction: var(--orientation);

    /* for initial slide position */
    scroll-snap-type: both mandatory;
    max-height: calc(var(--max-slide-height));
  }

  [data-qui-carousel-slide] {
    /* default, feel free to override */
    --total-gap-width: calc(var(--gap) * (var(--slides-per-view) - 1));
    --available-slide-width: calc(100% - var(--total-gap-width));
    --slide-width: calc(var(--available-slide-width) / var(--slides-per-view));

    flex-basis: var(--slide-width);
    flex-shrink: 0;
    position: relative;
  }

  [data-qui-carousel-scroller][data-initial] {
    overflow: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    [data-qui-carousel-player] {
      display: none;
    }
  }

  /* workaround until scroll-snap-start is added to CSS */
  [data-qui-scroll-start] {
    --remove-flex-gap: calc(-1 * var(--gap) - 1px);
    clip-path: inset(50%);
    height: 1px;
    width: 1px;
    white-space: nowrap;
    visibility: hidden;
    display: none;
  }

  /* should not affect padding on non-scroller carousels */
  [data-qui-carousel-scroller] [data-qui-scroll-start] {
    display: revert;
  }

  /* Offsetting the scroll-start - Horizontal orientation */
  [data-qui-scroll-start][data-orientation='horizontal'][data-start] {
    margin-right: var(--remove-flex-gap);
  }

  [data-qui-scroll-start][data-orientation='horizontal'][data-end] {
    margin-left: var(--remove-flex-gap);
  }

  /* Vertical orientation (remove start gap) */
  [data-qui-scroll-start][data-orientation='vertical'][data-start] {
    margin-top: var(--remove-flex-gap);
  }

  [data-qui-scroll-start]::before {
    content: '';
    height: 1px;
    width: 1px;
    display: block;
    /* changes to none on first interaction */
    scroll-snap-align: var(--scroll-snap-align, start);
  }

  /* position the marker to the start */
  [data-qui-scroll-start][data-start]::before {
    margin-top: calc(var(--remove-flex-gap) * -1);
  }

  /* position the marker to the end */
  [data-qui-scroll-start][data-end]::before {
    margin-top: calc(var(--remove-flex-gap) * 1);
  }

  /* center verically */
  [data-qui-scroll-start][data-center]::before {
    position: absolute;
    margin-top: -0.5px;
    inset: 50%;
  }

  /* remove the marker's snap-align on hover */
  [data-qui-carousel-scroller]:hover [data-qui-scroll-start]::before {
    scroll-snap-align: unset;
  }

  [data-initial] [hidden] {
    display: none;
  }
}
`;export{E as s,b as u};
