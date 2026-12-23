import"./cbf-mywork-tabs.astro_astro_type_script_index_0_lang.-CryuNyB.js";import"./cbf-legacy-sow-intro-modal.astro_astro_type_script_index_0_lang.BNeEZbXv.js";import"./cbf-legacy-we-selector.astro_astro_type_script_index_0_lang.8jfMTFNb.js";import{i as G,b as g,A as V,t as U,a as j}from"./typography.C7xuE2z_.js";import{a as K}from"./a11y.c6v_nqwk.js";import{a as H}from"./announcer.dkeh-00N.js";import"./cbf-legacy-milestones-panel.astro_astro_type_script_index_0_lang.C3dGn_o2.js";import"./esa-tooltip.B4noqvLw.js";import{C as J,a as M,Y as v}from"./crs-commitments.cOn1_MsM.js";import"./boolish.DOQu-9JQ.js";const W={xs:"microcopy-xs",sm:"microcopy-sm",md:"microcopy-md",lg:"microcopy-lg"},Q={xs:"microcopy-xs-strong",sm:"microcopy-sm-strong",md:"microcopy-md-strong",lg:"microcopy-lg-strong"},X={xs:"microcopy-xs-subtle",sm:"microcopy-sm-subtle",md:"microcopy-md-subtle",lg:"microcopy-lg-subtle"},Z={xs:"microcopy-xs-subtle",sm:"microcopy-sm-subtle",md:"microcopy-md-subtle",lg:"microcopy-lg-subtle"};class ee extends G{constructor(){super(),this.onDocClick=t=>{this._open&&!t.composedPath().includes(this)&&this.closePanel()},this.onDocKeydown=t=>{t.key==="Escape"&&this._open&&this.closePanel()},this.togglePanel=()=>{const t=!this._open;this._open=t,t&&(this._highlighted=-1,requestAnimationFrame(()=>{this.renderRoot?.querySelector(".esa-filter-dropdown__search-input")?.focus()}))},this.onSearchInput=t=>{this._searchText=t.target.value,this._highlighted=-1},this.onKeydown=t=>{const a=this.filteredOptions,s=a.length-1;let r=this._highlighted;switch(t.key){case"ArrowDown":for(t.preventDefault(),r=r<s?r+1:0;a[r]?.disabled&&r<s;)r++;this._highlighted=r;break;case"ArrowUp":for(t.preventDefault(),r=r>0?r-1:s;a[r]?.disabled&&r>0;)r--;this._highlighted=r;break;case"Enter":t.preventDefault(),r>=0&&r<=s&&this.selectOption(a[r]);break;case"Escape":this.closePanel();break}},this.clear=t=>{t.stopPropagation(),this._selected=[],this.emitChange([])},this.wasEmpty=!1,this.name="",this.label="",this.options=[],this.multiple=!1,this.placeholder="",this.size="md",this._open=!1,this._searchText="",this._selected=[],this._highlighted=-1}static{this.properties={name:{type:String},label:{type:String},options:{type:Array},multiple:{type:Boolean,reflect:!0},placeholder:{type:String},size:{type:String,reflect:!0},_open:{state:!0},_searchText:{state:!0},_selected:{state:!0},_highlighted:{state:!0}}}closePanel(){if(!this._open)return;const t=this.renderRoot,a=!!t.activeElement;this._open=!1,a&&this.updateComplete.then(()=>{t.querySelector(".esa-filter-dropdown__trigger")?.focus()})}connectedCallback(){super.connectedCallback(),document.addEventListener("click",this.onDocClick,!0),document.addEventListener("keydown",this.onDocKeydown)}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("click",this.onDocClick,!0),document.removeEventListener("keydown",this.onDocKeydown)}get filteredOptions(){const t=this._searchText.toLowerCase();return t?this.options.filter(a=>a.label.toLowerCase().includes(t)):this.options}get hasSelection(){return this._selected.length>0}get buttonLabel(){if(this.multiple||this._selected.length===0)return this.label;const t=this.options.find(a=>a.value===this._selected[0]);return`${this.label}: ${t?.label??this._selected[0]}`}isSelected(t){return this._selected.includes(t)}selectOption(t){if(t.disabled)return;const a=t.value;if(this.multiple){const r=this._selected.indexOf(a)>=0?this._selected.filter(l=>l!==a):[...this._selected,a];this._selected=r,this._searchText="",this.emitChange(r),requestAnimationFrame(()=>{this.renderRoot?.querySelector(".esa-filter-dropdown__search-input")?.focus()})}else this._selected=[a],this._searchText="",this.emitChange([a]),this.closePanel()}emitChange(t){const a=this.multiple?t:t[0]??void 0;this.dispatchEvent(new CustomEvent("selection-change",{detail:{value:a},bubbles:!0,composed:!0}));const s=t.map(r=>{const l=this.options.find(d=>d.value===r);return{name:this.name,label:this.label,value:r,displayValue:l?.label??r}});this.dispatchEvent(new CustomEvent("esa-filter-change",{detail:{name:this.name,filters:s},bubbles:!0,composed:!0}))}updated(){this.announceEmptyResults()}announceEmptyResults(){const t=this._open&&!!this._searchText.trim()&&this.filteredOptions.length===0;t&&!this.wasEmpty&&H("No options match",{assertive:!0}),this.wasEmpty=t}render(){const t=this.filteredOptions,a=this.hasSelection?Q[this.size]:W[this.size];return g`
      <div class="esa-filter-dropdown">
        <button
          class="esa-filter-dropdown__trigger typography-${a} ${this.hasSelection?"esa-filter-dropdown__trigger--active":""}"
          type="button"
          aria-expanded=${this._open}
          aria-haspopup="listbox"
          @click=${this.togglePanel}
        >
          <span class="esa-filter-dropdown__label">${this.buttonLabel}</span>
          ${this.multiple&&this._selected.length>0?g`<span class="esa-filter-dropdown__count typography-microcopy-xs-strong"
                >${this._selected.length}</span
              >`:null}
          <span
            class="esa-filter-dropdown__arrow ${this._open?"esa-filter-dropdown__arrow--open":""}"
          >${te}</span>
        </button>

        ${this._open?g`<div class="esa-filter-dropdown__panel" role="listbox" id="listbox">
              <div class="esa-filter-dropdown__search">
                <!-- The search input had no accessible name — only a placeholder,
                     which is not a name and vanishes as soon as you type. The cue is
                     what makes announcing the option list on every keystroke
                     unnecessary. aria-activedescendant is what makes arrow-key
                     navigation audible: focus stays here, so without it the
                     highlighted option changes silently. Both IDREFs resolve inside
                     this shadow root, which is the only place they can. -->
                <input
                  class="esa-filter-dropdown__search-input typography-${X[this.size]}"
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="listbox"
                  aria-label=${"Filter "+this.label}
                  aria-describedby="cue"
                  aria-activedescendant=${this._highlighted>=0?`opt-${this._highlighted}`:V}
                  placeholder=${this.placeholder||"Search..."}
                  .value=${this._searchText}
                  @input=${this.onSearchInput}
                  @keydown=${this.onKeydown}
                  autocomplete="off"
                />
                <span class="visually-hidden" id="cue"
                  >Options filter as you type. Use the up and down arrows to review
                  them, Enter to toggle one.</span
                >
              </div>
              <div class="esa-filter-dropdown__options" role="group" aria-label=${this.label}>
                ${t.length===0?g`<div class="esa-filter-dropdown__empty">No options match.</div>`:t.map((s,r)=>g`<div
                        class="esa-filter-dropdown__option typography-${Z[this.size]}
                          ${s.disabled?"esa-filter-dropdown__option--disabled":""}
                          ${this._highlighted===r?"esa-filter-dropdown__option--highlighted":""}"
                        role="option"
                        id="opt-${r}"
                        aria-selected=${this.isSelected(s.value)}
                        aria-disabled=${s.disabled??!1}
                        @click=${()=>this.selectOption(s)}
                      >
                        <esa-checkbox
                          class="esa-filter-dropdown__checkbox"
                          size="sm"
                          ?checked=${this.isSelected(s.value)}
                          ?disabled=${s.disabled}
                          aria-hidden="true"
                          tabindex="-1"
                        ></esa-checkbox>
                        ${s.color?g`<span
                              class="esa-filter-dropdown__option-dot"
                              style="background:${s.color}"
                            ></span>`:null}
                        <span class="esa-filter-dropdown__option-label">${s.label}</span>
                      </div>`)}
              </div>
              <div class="esa-filter-dropdown__footer">
                <button
                  type="button"
                  class="esa-filter-dropdown__clear-link typography-microcopy-sm"
                  ?disabled=${!this.hasSelection}
                  @click=${this.clear}
                >Clear all</button>
              </div>
            </div>`:null}
      </div>
    `}static{this.styles=[U,K,j`
    :host {
      display: inline-block;

      --_filter-height: 40px;
      --_filter-padding-x: var(--spacing-400, 1rem);
      --_filter-radius: var(--radius-md, 0.5rem);
      --_filter-bg: var(--color-background-elevation-raised, #fcfcfc);
      --_filter-bg-active: var(--color-background-brand-subtle, #fbfefb);
      --_filter-text: var(--color-content-default, #202020);
      --_filter-text-active: var(--color-background-brand, #46a758);
      --_filter-border: var(--color-border-default, #cecece);
      --_filter-border-active: var(--color-background-brand, #46a758);
    }

    /* base :host = md. xs is one step below sm; sm/lg keep the old small/large values.
       The size steps carry geometry only — the text comes from a composite class
       named in render() (TRIGGER_TYPE / TRIGGER_ACTIVE_TYPE / OPTION_TYPE), so the
       trigger and the panel it opens stay on one rung by construction. */
    :host([size='xs']) {
      --_filter-height: 28px;
      --_filter-padding-x: var(--spacing-200, 0.5rem);
      --_filter-radius: var(--radius-sm, 0.25rem);
    }
    :host([size='sm']) {
      --_filter-height: 32px;
      --_filter-padding-x: var(--spacing-300, 0.75rem);
      --_filter-radius: var(--radius-sm, 0.25rem);
    }
    :host([size='lg']) {
      --_filter-height: 48px;
      --_filter-padding-x: var(--spacing-500, 1.5rem);
      --_filter-radius: var(--radius-md, 0.5rem);
    }

    .esa-filter-dropdown {
      position: relative;
      display: inline-flex;
    }

    .esa-filter-dropdown__trigger {
      display: inline-flex;
      align-items: center;
      gap: var(--spacing-100, 0.25rem);
      height: var(--_filter-height);
      padding-inline: var(--_filter-padding-x);
      border: var(--border-width-default, 1px) solid var(--_filter-border);
      border-radius: var(--_filter-radius);
      background: var(--_filter-bg);
      color: var(--_filter-text);
      cursor: pointer;
      white-space: nowrap;
      transition:
        background var(--transition-fast, 150ms ease),
        border-color var(--transition-fast, 150ms ease),
        color var(--transition-fast, 150ms ease);
      -webkit-appearance: none;
      appearance: none;
    }
    .esa-filter-dropdown__trigger:hover:not(.esa-filter-dropdown__trigger--active) {
      border-color: var(--_filter-border-active);
    }
    .esa-filter-dropdown__trigger:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #3e9b4f);
      outline-offset: var(--focus-ring-offset, 2px);
    }
    /* Weight comes from TRIGGER_ACTIVE_TYPE (label-*-strong) — same rung as the
       resting trigger, so applying a filter does not resize the bar. */
    .esa-filter-dropdown__trigger--active {
      background: var(--_filter-bg-active);
      border-color: var(--_filter-border-active);
      color: var(--_filter-text-active);
    }
    /* Open (panel showing) but nothing selected yet → just lift the border. */
    .esa-filter-dropdown__trigger[aria-expanded='true']:not(.esa-filter-dropdown__trigger--active) {
      border-color: var(--_filter-border-active);
    }

    .esa-filter-dropdown__label {
      /* clip/visible, not "overflow: hidden" — the trigger sets a microcopy composite,
         whose line-height "none" (1) leaves the line box 1em against DM Sans's 1.30em
         glyph box, so hiding the Y axis clips the descenders in a label like
         "Category" or "Region type". Same fix as esa-file-list's .file__name, where
         the arithmetic is written out. */
      overflow-x: clip;
      overflow-y: visible;
      text-overflow: ellipsis;
      max-width: 200px;
    }

    .esa-filter-dropdown__count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 1.25rem;
      height: 1.25rem;
      padding-inline: 0.3rem;
      border-radius: var(--radius-pill, 9999px);
      background: var(--color-background-brand, #46a758);
      color: var(--color-content-default-knockout, #fcfcfc);
    }

    .esa-filter-dropdown__arrow {
      display: inline-flex;
      width: 20px;
      height: 20px;
      transition: transform var(--transition-fast, 150ms ease);
    }
    .esa-filter-dropdown__arrow svg { width: 20px; height: 20px; }
    .esa-filter-dropdown__arrow--open {
      transform: rotate(180deg);
    }

    .esa-filter-dropdown__clear {
      display: inline-flex;
      align-items: center;
      cursor: pointer;
      opacity: 0.8;
      transition: opacity var(--transition-fast, 150ms ease);
    }
    .esa-filter-dropdown__clear:hover { opacity: 1; }
    .esa-filter-dropdown__clear svg { width: 16px; height: 16px; }

    .esa-filter-dropdown__panel {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      z-index: var(--z-dropdown, 50);
      min-width: var(--filter-dropdown-min-width, 200px);
      max-height: 300px;
      background: var(--color-background-elevation-raised, #fcfcfc);
      border: var(--border-width-default, 1px) solid
        var(--color-border-default, #cecece);
      border-radius: var(--radius-md, 0.5rem);
      box-shadow: var(--elevation-4, 0 6px 24px -6px rgba(0, 0, 0, 0.07));
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .esa-filter-dropdown__search {
      padding: var(--spacing-200, 0.5rem);
      border-bottom: var(--border-width-default, 1px) solid var(--color-border-default, #cecece);
    }
    .esa-filter-dropdown__search-input {
      /* A real <input> — it cannot wrap, so leading only sets the box height. */
      width: 100%;
      box-sizing: border-box;
      padding: var(--spacing-100, 0.25rem) var(--spacing-200, 0.5rem);
      border: var(--border-width-default, 1px) solid var(--color-border-default, #cecece);
      border-radius: var(--radius-sm, 0.25rem);
      background: var(--color-background-elevation-raised, #fcfcfc);
      color: var(--color-content-default, #202020);
      /* Suppressed only because the :focus rule below paints the ring. */
      outline: none;
    }
    /* This ring was three problems in one rule until 2026-08-16: it was 1px, which
       is half the area Focus Appearance asks for; it read --color-background-brand
       directly, so a spoke re-pointing --focus-ring-color left this one field
       behind; and it fired on mouse. Now the house shape. :focus-visible is safe
       here even though it is a text input — engines match :focus-visible on text
       entry whether it was clicked or tabbed to. */
    .esa-filter-dropdown__search-input:focus-visible {
      border-color: var(--form-border-color-focus, #3e9b4f);
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #3e9b4f);
      outline-offset: var(--focus-ring-offset, 2px);
    }

    .esa-filter-dropdown__options {
      margin: 0;
      padding: var(--spacing-100, 0.25rem) 0;
      overflow-y: auto;
      max-height: 240px;
    }
    .esa-filter-dropdown__option {
      display: flex;
      align-items: center;
      gap: var(--spacing-200, 0.5rem);
      padding: var(--spacing-150, 0.375rem) var(--spacing-300, 0.75rem);
      color: var(--color-content-default, #202020);
      cursor: pointer;
      user-select: none;
      transition: background var(--transition-fast, 150ms ease);
    }
    .esa-filter-dropdown__option:hover:not(.esa-filter-dropdown__option--disabled),
    .esa-filter-dropdown__option--highlighted:not(.esa-filter-dropdown__option--disabled) {
      background: var(--color-background-elevation-sunken, #f0f0f0);
    }
    .esa-filter-dropdown__option--disabled {
      opacity: 0.5;
      cursor: default;
      pointer-events: none;
    }
    /* Display-only: the row owns the click so the box never double-toggles. */
    .esa-filter-dropdown__checkbox {
      pointer-events: none;
      flex-shrink: 0;
    }
    /* Optional per-option color dot (options[].color) */
    .esa-filter-dropdown__option-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .esa-filter-dropdown__option-label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .esa-filter-dropdown__empty {
      padding: var(--spacing-300, 0.75rem);
      color: var(--color-content-default-secondary, #646464);
      font-style: var(--font-style-italic, italic);
      text-align: center;
    }

    .esa-filter-dropdown__footer {
      display: flex;
      justify-content: flex-end;
      padding: var(--spacing-200, 0.5rem);
      border-top: var(--border-width-default, 1px) solid var(--color-border-default, #cecece);
    }
    .esa-filter-dropdown__clear-link {
      background: none;
      border: none;
      color: var(--color-content-brand, #2a7e3b);
      cursor: pointer;
      padding: var(--spacing-100, 0.25rem) var(--spacing-200, 0.5rem);
      border-radius: var(--radius-sm, 0.25rem);
    }
    .esa-filter-dropdown__clear-link:hover:not(:disabled) {
      background: var(--color-background-elevation-sunken, #f0f0f0);
    }
    .esa-filter-dropdown__clear-link:disabled {
      color: var(--color-content-default-secondary, #646464);
      cursor: not-allowed;
    }

    /* FORCED COLORS. This list is the one that mostly survives already: selection
       is carried by a nested <esa-checkbox> with a real glyph and a real border,
       not by a row tint. Only the keyboard cursor needs restoring.

       The per-option colour dot is the exception — it is an inline
       per-option background colour with no label of any kind, so it is content
       rather than decoration and opts out. Without the opt-out every dot renders
       identically and the colour dimension of the filter is simply gone. */
    @media (forced-colors: active) {
      .esa-filter-dropdown__option--highlighted {
        outline: 2px solid CanvasText;
        outline-offset: -2px;
      }
      .esa-filter-dropdown__option--disabled { color: GrayText; }
      .esa-filter-dropdown__option-dot {
        forced-color-adjust: none;
        outline: 1px solid CanvasText;
      }
    }
  `]}}const te=g`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>`;customElements.get("esa-filter-dropdown")||customElements.define("esa-filter-dropdown",ee);function re(e){const t=[];return v.forEach((a,s)=>{const r=e[String(a)],l=t[t.length-1];l&&l.status===r?(l.endIndex=s,l.span+=1):t.push({status:r,startIndex:s,endIndex:s,span:1})}),t}function se(e){const t=v[e.startIndex],a=v[e.endIndex],s=e.status||"Unset";return e.span>1?`${t}–${a}: ${s}`:`${t}: ${s}`}function oe(e){const t=v[e.startIndex],a=v[e.endIndex],s=e.status||"Unset";return e.span>1?`${s}, ${t}–${a} (${e.span} years)`:`${s}, ${t}`}function ae(e,t){e.querySelectorAll(":scope > .cbf-crs-dashboard__segment-tip").forEach(d=>d.remove());const a=e.querySelector(".cbf-crs-dashboard__now-line"),s=e.getAttributeNames().find(d=>d.startsWith("data-astro-cid-")),r=re(t);r.forEach(d=>{const p=document.createElement("esa-tooltip");p.className="cbf-crs-dashboard__segment-tip",p.setAttribute("text",oe(d)),p.style.gridColumn=`${d.startIndex+1} / ${d.endIndex+2}`;const u=document.createElement("span");u.className="cbf-crs-dashboard__segment",u.dataset.variant=M[d.status]??"secondary",s&&(p.setAttribute(s,""),u.setAttribute(s,"")),p.appendChild(u),a?e.insertBefore(p,a):e.appendChild(p)});const l=e.closest("[data-crs-row]")?.dataset.number??"";e.setAttribute("aria-label",`Status timeline for ${l}: ${r.map(se).join("; ")}`)}const ie=[()=>!0,e=>e.commitmentType==="Reporting",e=>e.category==="Habitat"&&e.subcategory==="Tributary",e=>e.category==="Habitat"&&e.subcategory==="Estuary",e=>e.category==="Above Anadromy",e=>e.category==="Hatchery",e=>e.category==="Predation",e=>e.category==="Hydro",e=>e.subcategory==="RM&E"],ne={total:null,"in-progress":["In Progress"],"not-started":["Not Started"],delayed:["Delayed"],complete:["Complete"],closed:["Closed"],future:["Future"],unset:[""]};function le(e){const t=e.querySelector("[data-crs-tabs]"),a=Array.from(e.querySelectorAll(".cbf-crs-dashboard__status-chip")),s=e.querySelector("[data-crs-search]"),r=e.querySelector("[data-crs-type-filter]"),l=e.querySelector("[data-crs-source-filter]"),d=Array.from(e.querySelectorAll("[data-crs-row]")),p=e.querySelector(".cbf-crs-dashboard__scroll"),u=e.querySelector("[data-crs-empty]"),I=new Map;e.querySelectorAll("[data-stat-key]").forEach(i=>{const o=i.querySelector(".esa-stat__value");o&&I.set(i.dataset.statKey??"",o)});let O=0,S="",R="",T=[],$=[];function f(){const i=ie[O]??(()=>!0),o=R.trim().toLowerCase(),n=[];for(const c of d){const b={category:c.dataset.category??"",subcategory:c.dataset.subcategory??"",commitmentType:c.dataset.type??""},x=c.dataset.status??"",k=JSON.parse(c.dataset.source||"[]"),E=i(b)&&(T.length===0||T.includes(b.commitmentType))&&($.length===0||k.some(F=>$.includes(F)))&&(S===""||x===S)&&(o===""||(c.dataset.search??"").includes(o));c.hidden=!E,E&&n.push(x)}for(const[c,b]of Object.entries(ne)){const x=b===null?n.length:n.filter(E=>b.includes(E)).length,k=I.get(c);k&&(k.textContent=String(x))}const h=n.length>0;u&&(u.hidden=h),p&&(p.hidden=!h)}const Y=2,z=3,C=e.querySelector("[data-crs-trib-viz-open]");C?.addEventListener("click",()=>{document.dispatchEvent(new CustomEvent("crs-trib-viz:open"))});const A=e.querySelector("[data-crs-estuary-viz-open]");A?.addEventListener("click",()=>{document.dispatchEvent(new CustomEvent("crs-estuary-viz:open"))}),t?.addEventListener("tabchange",i=>{const o=i.detail?.index;typeof o=="number"&&(O=o,C&&(C.hidden=o!==Y),A&&(A.hidden=o!==z),f())}),a.forEach(i=>{i.addEventListener("click",()=>{S=i.dataset.value??"",a.forEach(o=>o.setAttribute("aria-checked",String(o===i))),f()})});const L=i=>{const o=i.detail?.value;return Array.isArray(o)?o:[]};r?.addEventListener("selection-change",i=>{T=L(i),f()}),l?.addEventListener("selection-change",i=>{$=L(i),f()}),s?.addEventListener("input",()=>{R=s.value??"",f()});const y=e.querySelector("[data-crs-edit-toggle]"),q=e.querySelector("[data-crs-edit-dialog]"),D=e.querySelector("[data-crs-edit-desc]"),w=e.querySelector("[data-crs-edit-select]"),B=e.querySelector("[data-crs-edit-cancel]"),N=e.querySelector("[data-crs-edit-save]"),P=Array.from(e.querySelectorAll(".cbf-crs-dashboard__edit-cell"));let m=!1,_=null;y?.addEventListener("click",()=>{m=!m,e.classList.toggle("is-edit-mode",m),P.forEach(n=>{n.tabIndex=m?0:-1});const i=m?y.dataset.labelLeave:y.dataset.labelEnter,o=y.querySelector(".esa-button__label");o&&i&&(o.textContent=i)}),P.forEach(i=>{i.addEventListener("click",()=>{const o=i.closest("[data-crs-row]"),n=Number(i.dataset.year);if(!o||!Number.isFinite(n))return;const h=JSON.parse(o.dataset.statusByYear||"{}");_={row:o,year:n},D&&(D.textContent=`${o.dataset.title??""} (${o.dataset.number??""}) — status for ${n}`),w&&(w.value=h[String(n)]??""),q?.show()})}),B?.addEventListener("click",()=>{q?.close(),_=null}),N?.addEventListener("click",()=>{if(!_||!w)return;const{row:i,year:o}=_,n=JSON.parse(i.dataset.statusByYear||"{}"),h=w.value;h===""?delete n[String(o)]:n[String(o)]=h,i.dataset.statusByYear=JSON.stringify(n);const c=i.querySelector("[data-crs-bar]");c&&ae(c,n),o===J&&(i.dataset.status=h,f()),document.querySelector("[data-snackbar]")?.success?.(`${i.dataset.number}: ${o} status set to ${h||"Unset"}.`,{duration:4e3}),q?.close(),_=null}),e.querySelectorAll("[data-crs-docmark]").forEach(i=>{i.addEventListener("click",()=>{const o=i.closest("[data-crs-row]");o&&document.dispatchEvent(new CustomEvent("crs-doc-due-dates:open",{detail:{number:o.dataset.number??"",title:o.dataset.title??"",year:Number(i.dataset.year)}}))})}),f()}document.querySelectorAll(".cbf-crs-dashboard").forEach(le);
