import"./esa-text-field.astro_astro_type_script_index_0_lang.zjCVt3Qz.js";import"./esa-radio-group.astro_astro_type_script_index_0_lang.C5YiBgOH.js";import"./esa-file-upload.DiaxXqAO.js";import{i as L,b as l,t as D,a as I}from"./typography.C7xuE2z_.js";import{b as M}from"./boolish.DOQu-9JQ.js";import{s as T,aN as $,l as H,E as C,aD as O,aO as R,Z as N,aP as q,an as A,a2 as j,v as B}from"./lib-mvp-review.B_Bi27eO.js";import"./a11y.c6v_nqwk.js";import"./announcer.dkeh-00N.js";class V extends L{static{this.properties={files:{type:Array},removable:{type:Boolean,reflect:!0},downloadable:{type:Boolean,reflect:!0,converter:M}}}constructor(){super(),this.files=[],this.removable=!1,this.downloadable=!0}emit(a,i,r){this.dispatchEvent(new CustomEvent(a,{detail:{file:i,index:r},bubbles:!0,composed:!0}))}onRemove(a){const i=this.files[a];this.files=this.files.filter((r,o)=>o!==a),this.emit("remove",i,a)}render(){return this.files.length?l`
      <ul class="list">
        ${this.files.map((a,i)=>l`<li class="file typography-microcopy-sm-subtle">
            <span class="file__icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" />
              </svg>
            </span>
            ${a.href?l`<a class="file__name" href=${a.href} title=${a.name}>${a.name}</a>`:l`<span class="file__name" title=${a.name}>${a.name}</span>`}
            <span class="file__actions">
              ${this.downloadable?l`<button
                    class="file__btn"
                    type="button"
                    aria-label=${"Download "+a.name}
                    @click=${()=>this.emit("download",a,i)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" />
                    </svg>
                  </button>`:null}
              ${this.removable?l`<button
                    class="file__btn file__btn--remove"
                    type="button"
                    aria-label=${"Remove "+a.name}
                    @click=${()=>this.onRemove(i)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                    </svg>
                  </button>`:null}
            </span>
          </li>`)}
      </ul>
    `:l``}static{this.styles=[D,I`
    :host {
      display: block;
    }
    .list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--spacing-150, 6px);
    }
    .file {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: var(--spacing-200, 8px);
      /* hub-edit-approved: Andrew (front-end architect) approved in-session — add a
         backward-compatible density knob so consumers can give file rows more breathing
         room without restyling the shadow DOM. Defaults reproduce the original tight row. */
      padding: var(--file-list-row-padding-y, 2px)
        var(--file-list-row-padding-x, var(--spacing-300, 12px));
      /* --border-width-default, not --form-border-width: a file row is not a form
         control, and the colour half of this very declaration already reads the
         tier-2 role. --form-border-width is a thin alias over the same token, so
         this is value-neutral and stops a spoke's input restyling from reaching
         file rows. */
      border: var(--border-width-default, 1px) solid var(--color-border-default, #cecece);
      border-radius: var(--radius-sm, 0.25rem);
      background: var(--color-background-elevation-raised, #fcfcfc);
    }
    .file__icon {
      display: inline-flex;
      color: var(--color-content-default-secondary, #646464);
    }
    .file__icon svg {
      width: 16px;
      height: 16px;
    }
    .file__name {
      min-width: 0;
      /* CLIP THE X AXIS ONLY — "overflow: hidden" here sliced the descenders off
         every g/j/p/q/y in a filename. The row carries .typography-microcopy-sm-subtle,
         so line-height is "none" (1): the line box is exactly 1em tall while DM Sans's
         glyph box needs 1.30em (0.99 ascent + 0.31 descent). Half-leading is therefore
         NEGATIVE (-0.15em) and the baseline sits 0.16em off the bottom, but the
         descender ink reaches 0.21em — ~1px of it below the box at 14px. Hiding both
         axes clips that ink; hiding one and leaving the other visible does not.
         clip/visible is the legal pair (hidden/visible is not — it computes to auto
         and can grow a scrollbar), text-overflow: ellipsis still applies, and the box
         height is unchanged, so nothing in the grid row moves. Verified truncating in
         Chromium, WebKit and Firefox. Do not collapse this back to "overflow: hidden". */
      overflow-x: clip;
      overflow-y: visible;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--color-content-default, #202020);
      /* Transparent, not 'none'. text-decoration-color IS force-adjusted, so the
         underline comes back in forced colors and a linked filename stays
         distinguishable from an unlinked one — which here is otherwise a pure
         colour difference. Removing the decoration outright cannot come back. */
      text-decoration-color: transparent;
    }
    a.file__name {
      color: var(--color-content-brand, #2a7e3b);
    }
    a.file__name:hover {
      text-decoration: underline;
    }
    .file__actions {
      display: inline-flex;
      align-items: center;
      gap: var(--spacing-050, 2px);
    }
    .file__btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--color-content-default-secondary, #646464);
      border-radius: var(--radius-sm, 0.25rem);
      cursor: pointer;
      flex-shrink: 0;
      transition:
        background var(--transition-fast, 150ms ease),
        color var(--transition-fast, 150ms ease);
    }
    .file__btn svg {
      width: 15px;
      height: 15px;
    }
    .file__btn:hover {
      background: var(--color-background-elevation-sunken, #f0f0f0);
      color: var(--color-content-default, #202020);
    }
    .file__btn--remove:hover {
      color: var(--color-content-utility-danger, #ce2c31);
    }
    .file__btn:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #3e9b4f);
      outline-offset: 1px;
    }
  `]}}customElements.get("esa-file-list")||customElements.define("esa-file-list",V);const c=document.querySelector("[data-lmsd]"),p=c?.dataset.sheet??"",d=T[p];if(c&&d){const h=`cbf-libmvp-sheet:${p}`,a=`cbf-libmvp-lines:${p}`,i=e=>{try{const t=window.sessionStorage?.getItem(e);return t?JSON.parse(t):null}catch{return null}},r=i(h)??{},o={name:r.name??d.name??"",type:$.some(e=>e.value===r.type)?r.type:d.type,document:r.document!==void 0?r.document:d.document},f=()=>{try{window.sessionStorage?.setItem(h,JSON.stringify(o))}catch{}};let v=H(),x=null;const n=e=>c.querySelector(e),m=(e,t)=>{e&&(e.hidden=!t)},_=(e,t)=>{e&&e.textContent!==t&&(e.textContent=t)},k=()=>{const e=i(a);return Array.isArray(e)?e:d.lines},b=()=>document.documentElement.dataset.cbfRole!=="cor"&&B(v),E=()=>{_(c.querySelector(".esa-stat__value"),N(x??q(d,k())))},g=()=>{const e=A({...d,...o,lines:k()},{openRequired:j(v)});n("[data-lmsd-issues]").replaceChildren(...e.map(t=>{const s=document.createElement("li");return s.textContent=t,s})),m(n("[data-lmsd-issues-wrap]"),e.length>0)},S=()=>{const e=n("[data-lmsd-doc]"),t=o.document;e&&(e.files=t?[{name:t.uploadedOn?`${t.name} · attached ${t.uploadedOn}`:t.name}]:[]),m(e,!!t),m(n("[data-lmsd-no-doc]"),!t&&!b()),m(n("[data-lmsd-upload-wrap]"),!t&&b())},w=()=>{const e=!b(),t=n("[data-lmsd-name]");t&&(t.disabled=e);const s=n("[data-lmsd-doc]");s&&(s.removable=!e);const u=n("[data-lmsd-type-wrap]");u&&(u.inert=e),S()},y=()=>{_(n("[data-lmsd-needs]"),R(o.type).needs),E(),g(),w()};customElements.whenDefined("esa-text-field").then(()=>{const e=n("[data-lmsd-name]");e&&(e.value=o.name)}),customElements.whenDefined("esa-radio-group").then(()=>{const e=n("[data-lmsd-type]");e&&(e.options=$.map(({value:t,label:s})=>({value:t,label:s})),e.value=o.type)}),customElements.whenDefined("esa-file-list").then(S),y(),document.addEventListener(C.totals,e=>{e.detail?.budget===p&&(typeof e.detail.total=="number"&&(x=e.detail.total),E(),g())}),document.addEventListener(C.review,e=>{e.detail?.review&&(v=e.detail.review),g(),w()}),document.addEventListener("cbf-role:change",w),c.addEventListener("input",e=>{e.target.matches("[data-lmsd-name]")&&(o.name=String(e.target.value??""),f())}),c.addEventListener("change",e=>{const t=e.target;if(t.matches("[data-lmsd-name]"))o.name=String(t.value??"");else if(t.matches("[data-lmsd-type]")){if(!t.value)return;o.type=t.value}else if(t.matches("[data-lmsd-upload]")){const s=(e.detail?.files??[])[0];if(!s)return;o.document={name:s.name,size:s.size,uploadedOn:O.today};const u=t.cloneNode(!1);t.replaceWith(u)}else return;f(),y()}),c.addEventListener("remove",e=>{e.target.matches("[data-lmsd-doc]")&&(o.document=null,f(),y())})}
