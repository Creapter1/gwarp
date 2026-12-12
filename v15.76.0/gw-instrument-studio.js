/* gw-instrument-studio.js - the ZapWarp Instrument Studio (Instrument Playground + the instrument engine the Song maker plays).
   Moved out of app.html on 11 Dec 2026 (code unchanged) so songmaker.html can play the same instruments. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const INSTRUMENTS = [
    {id:1,name:'Piano',group:'Keys',icon:'fa-music',desc:'Bright, familiar piano tone',wave:'triangle',partials:[1,.52,.25,.12,.055],attack:.8,pluck:true,vibrato:0},
    {id:2,name:'Electric Piano',group:'Keys',icon:'fa-music',desc:'Soft bell-like electric keys',wave:'sine',partials:[1,.5,.28,.14,.06],attack:1,pluck:true,vibrato:0},
    {id:3,name:'Organ',group:'Keys',icon:'fa-sliders',desc:'Smooth, steady sustained notes',wave:'sine',partials:[1,.7,.43,.27,.15],attack:1.5,pluck:false,vibrato:0},
    {id:4,name:'Guitar',group:'Strings',icon:'fa-guitar',desc:'Warm, plucked string sound',wave:'triangle',partials:[1,.36,.18,.07],attack:.8,pluck:true,vibrato:0},
    {id:5,name:'Electric Guitar',group:'Strings',icon:'fa-guitar',desc:'Biting electric string tone',wave:'sawtooth',partials:[1,.28,.19,.1],attack:.8,pluck:true,vibrato:.03},
    {id:6,name:'Bass',group:'Strings',icon:'fa-guitar',desc:'Round, low-end foundation',wave:'triangle',partials:[1,.34,.13,.05],attack:.8,pluck:true,vibrato:0},
    {id:7,name:'Pizzicato',group:'Strings',icon:'fa-guitar',desc:'Short, bouncy string pluck',wave:'triangle',partials:[1,.44,.2,.08],attack:.45,pluck:true,vibrato:0},
    {id:8,name:'Cello',group:'Strings',icon:'fa-guitar',desc:'Deep, expressive bowed tone',wave:'sawtooth',partials:[1,.36,.2,.1],attack:2.7,pluck:false,vibrato:.25},
    {id:9,name:'Trombone',group:'Winds',icon:'fa-bullhorn',desc:'Brassy and bold',wave:'sawtooth',partials:[1,.42,.28,.14],attack:1.5,pluck:false,vibrato:.12},
    {id:10,name:'Clarinet',group:'Winds',icon:'fa-music',desc:'Rounded, woody wind tone',wave:'square',partials:[1,.14,.08,.04],attack:2,pluck:false,vibrato:.07},
    {id:11,name:'Saxophone',group:'Winds',icon:'fa-music',desc:'Reedy, warm and expressive',wave:'sawtooth',partials:[1,.4,.23,.11],attack:1.8,pluck:false,vibrato:.2},
    {id:12,name:'Flute',group:'Winds',icon:'fa-wind',desc:'Airy and clear',wave:'sine',partials:[1,.1,.035,.015],attack:2,pluck:false,vibrato:.06},
    {id:13,name:'Wooden Flute',group:'Winds',icon:'fa-wind',desc:'Soft, breathy flute color',wave:'triangle',partials:[1,.14,.045,.02],attack:2.3,pluck:false,vibrato:.04},
    {id:14,name:'Bassoon',group:'Winds',icon:'fa-music',desc:'Warm, low double-reed tone',wave:'sawtooth',partials:[1,.34,.22,.12],attack:2.2,pluck:false,vibrato:.08},
    {id:15,name:'Choir',group:'Winds',icon:'fa-microphone',desc:'Smooth, vowel-like pad',wave:'sine',partials:[1,.3,.2,.1],attack:5,pluck:false,vibrato:.08},
    {id:16,name:'Vibraphone',group:'Mallets',icon:'fa-bell',desc:'Shimmering metal bars',wave:'sine',partials:[1,.38,.18,.08],attack:.6,pluck:true,vibrato:.015},
    {id:17,name:'Music Box',group:'Mallets',icon:'fa-music',desc:'Tiny, bright bell notes',wave:'sine',partials:[1,.56,.34,.2,.1],attack:.4,pluck:true,vibrato:0},
    {id:18,name:'Steel Drum',group:'Mallets',icon:'fa-drum',desc:'Tropical, metallic plucks',wave:'sine',partials:[1,.46,.24,.13],attack:.55,pluck:true,vibrato:.01},
    {id:19,name:'Marimba',group:'Mallets',icon:'fa-tree',desc:'Warm wooden percussion notes',wave:'sine',partials:[1,.32,.11,.04],attack:.5,pluck:true,vibrato:0},
    {id:20,name:'Synth Lead',group:'Synth',icon:'fa-wave-square',desc:'Bright, modern melody voice',wave:'sawtooth',partials:[1,.28,.18,.1],attack:1,pluck:false,vibrato:.03},
    {id:21,name:'Synth Pad',group:'Synth',icon:'fa-cloud',desc:'Wide, soft sustained texture',wave:'sawtooth',partials:[1,.18,.15,.08],attack:8,pluck:false,vibrato:.025}
  ];
  const DRUMS = [
    {name:'Snare Drum',kind:'snare',icon:'fa-drum'},{name:'Bass Drum',kind:'kick',icon:'fa-drum'},
    {name:'Side Stick',kind:'stick',icon:'fa-grip-lines-vertical'},{name:'Crash Cymbal',kind:'crash',icon:'fa-star'},
    {name:'Open Hi-Hat',kind:'hatopen',icon:'fa-bell'},{name:'Closed Hi-Hat',kind:'hatclosed',icon:'fa-bell'},
    {name:'Tambourine',kind:'tambourine',icon:'fa-bars-staggered'},{name:'Hand Clap',kind:'clap',icon:'fa-hands-clapping'},
    {name:'Claves',kind:'claves',icon:'fa-tree'},{name:'Wood Block',kind:'wood',icon:'fa-tree'},
    {name:'Cowbell',kind:'cowbell',icon:'fa-bell'},{name:'Triangle',kind:'triangle',icon:'fa-play'},
    {name:'Bongo',kind:'bongo',icon:'fa-drum'},{name:'Conga',kind:'conga',icon:'fa-drum'},
    {name:'Cabasa',kind:'cabasa',icon:'fa-bars-staggered'},{name:'Guiro',kind:'guiro',icon:'fa-bars-staggered'},
    {name:'Vibraslap',kind:'vibraslap',icon:'fa-drum'},{name:'Cuica',kind:'cuica',icon:'fa-drum'}
  ];
  const GROUPS = [ ['all','All instruments'],['Keys','Keys'],['Strings','Strings'],['Winds','Winds'],['Mallets','Mallets'],['Synth','Synth'],['drums','Drums'] ];
  const NOTES = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const state = {group:'all',instrument:'Piano',low:48,lastMidi:60,nodes:new Set(),stepPattern:[true,false,true,false,true,false,true,false],lastAssetName:null};

  function initMarkup(){
    const panel=by('panelSounds');
    if(!panel || by('gwInstrumentStudio')) return;
    const root=document.createElement('section'); root.id='gwInstrumentStudio'; root.setAttribute('aria-label','Instrument Studio');
    root.innerHTML = `
      <div class="gw-inst-head"><div><div class="gw-inst-title"><i class="fa-solid fa-music" aria-hidden="true"></i> Instrument Playground</div><div class="gw-inst-subtitle">Choose an instrument, play a note, and shape the sound. Save a note to your Sprite when you like it.</div></div><span class="gw-inst-pill">21 instruments · 18 drum sounds</span></div>
      <div><div class="gw-inst-section-label">1 · Choose a sound</div><div class="gw-inst-groups" id="gwInstGroups"></div></div>
      <div id="gwInstPickSection"><div class="gw-inst-grid" id="gwInstPicks"></div></div>
      <div id="gwInstDrumSection" hidden><div class="gw-inst-section-label">Tap to play a drum</div><div class="gw-inst-drum-grid" id="gwInstDrumPicks"></div><div class="gw-inst-status" id="gwInstDrumStatus" role="status" aria-live="polite">Tap any pad to play it.</div><div class="gw-inst-hint">The sound-shaping controls below adjust brightness, fade-in, fade-out, echo, and volume for the drum pads too.</div></div>
      <div class="gw-inst-workbench" id="gwInstWorkbench">
        <div class="gw-inst-panel">
          <div class="gw-inst-panel-head"><div><div class="gw-inst-active-name" id="gwInstActiveName">Piano</div><div class="gw-inst-active-desc" id="gwInstActiveDesc">Bright, familiar piano tone</div></div><label style="font-size:10px;color:#9aabc0;font-weight:800">Pitch range<br><select id="gwInstRange" class="gw-inst-select"><option value="36">Low · C2–B3</option><option value="48" selected>Mid · C3–B4</option><option value="60">High · C4–B5</option><option value="72">Upper · C5–B6</option><option value="84">Top · C6–B7</option></select></label></div>
          <div class="gw-inst-section-label">2 · Tap the notes</div><div id="gwInstKeyboard" class="gw-inst-note-grid" aria-label="Two octave note pad"></div>
          <div class="gw-inst-actions"><button class="gw-inst-action primary" id="gwInstChord"><i class="fa-solid fa-music" aria-hidden="true"></i> Play a chord</button><button class="gw-inst-action" id="gwInstArp">↗ Play an arpeggio</button><button class="gw-inst-action" id="gwInstStop"><i class="fa-solid fa-stop" aria-hidden="true"></i> Stop</button></div>
          <div class="gw-inst-status" id="gwInstStatus" role="status" aria-live="polite">Choose a sound and tap a note.</div>
        </div>
        <div class="gw-inst-panel">
          <div class="gw-inst-panel-head"><div><div class="gw-inst-active-name">3 · Shape your sound</div><div class="gw-inst-active-desc">Small changes can make the same note feel completely different.</div></div></div>
          <div class="gw-inst-sliders">
            <div class="gw-inst-control"><label for="gwPatchBrightness">Brightness</label><output id="gwPatchBrightnessValue">7.5 kHz</output><input id="gwPatchBrightness" type="range" min="500" max="12000" step="100" value="7500"/></div>
            <div class="gw-inst-control"><label for="gwPatchAttack">Fade in</label><output id="gwPatchAttackValue">20 ms</output><input id="gwPatchAttack" type="range" min="1" max="450" step="1" value="20"/></div>
            <div class="gw-inst-control"><label for="gwPatchRelease">Fade out</label><output id="gwPatchReleaseValue">280 ms</output><input id="gwPatchRelease" type="range" min="50" max="1500" step="10" value="280"/></div>
            <div class="gw-inst-control"><label for="gwPatchEcho">Echo</label><output id="gwPatchEchoValue">12%</output><input id="gwPatchEcho" type="range" min="0" max="50" step="1" value="12"/></div>
            <div class="gw-inst-control"><label for="gwPatchVolume">Volume</label><output id="gwPatchVolumeValue">72%</output><input id="gwPatchVolume" type="range" min="0" max="100" step="1" value="72"/></div>
          </div>
          <div class="gw-inst-actions"><button class="gw-inst-action" id="gwInstRandomize"><i class="fa-solid fa-dice" aria-hidden="true"></i> Surprise me</button><button class="gw-inst-action good" id="gwInstAddSound">＋ Add note to Sprite</button></div>
          <div class="gw-inst-hint" style="margin-top:9px">“Add note to Sprite” renders a small WAV with your current instrument and settings, then makes it available in the Sound blocks.</div>
        </div>
      </div>
      <div class="gw-inst-panel" style="padding:10px 12px"><div class="gw-inst-panel-head" style="margin-bottom:7px"><div><div class="gw-inst-section-label" style="margin:0">Use instruments in your loop</div><div class="gw-inst-active-desc">Choose a voice for each part of the Loop Builder.</div></div></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px"><label style="font-size:10px;color:#cbd5e1;font-weight:800">Melody<select class="gw-inst-select" id="gwTrackLead" style="display:block;width:100%;margin-top:5px"></select></label><label style="font-size:10px;color:#cbd5e1;font-weight:800">Bass<select class="gw-inst-select" id="gwTrackBass" style="display:block;width:100%;margin-top:5px"></select></label><label style="font-size:10px;color:#cbd5e1;font-weight:800">Chords<select class="gw-inst-select" id="gwTrackChords" style="display:block;width:100%;margin-top:5px"></select></label></div></div>
      <div class="gw-inst-footnote">All 21 Scratch Music instrument presets are included. Original Scratch VM note samples load when available; synthesized local voices keep the studio playable offline.</div>`;
    const marker=by('gwSoundViewportMarker'); panel.insertBefore(root, marker || panel.firstElementChild);
    const guide=document.createElement('div');guide.id='gwBlockShapeGuide';guide.innerHTML='<span class="gw-guide-key"><i class="gw-guide-mark stack"></i> Stack: plugs above + below</span><span class="gw-guide-key"><i class="gw-guide-mark hat"></i> Hat: starts a script</span><span class="gw-guide-key"><i class="gw-guide-mark cap"></i> Cap: ends a stack</span><span class="gw-guide-key"><i class="gw-guide-mark reporter"></i> Oval: gives a value</span><span class="gw-guide-key"><i class="gw-guide-mark boolean"></i> Hex: true / false</span><span class="gw-guide-key"><i class="gw-guide-mark control"></i> C-block: holds other blocks</span>';
    const palette=by('paletteContainer'), paletteHeader=palette?.querySelector(':scope > .p-3.border-b');
    // v15.14.1 (owner): the block-shape guide strip is no longer shown above the palette; each block still says its shape when you point at it
    void palette; void paletteHeader;
  }
  function currentInstrument(){return INSTRUMENTS.find(x=>x.name===state.instrument)||INSTRUMENTS[0];}
  function currentPatch(){return {brightness:+by('gwPatchBrightness').value,attack:+by('gwPatchAttack').value,release:+by('gwPatchRelease').value,echo:+by('gwPatchEcho').value,volume:+by('gwPatchVolume').value};}
  function updateSliderLabels(){
    const b=+by('gwPatchBrightness').value;by('gwPatchBrightnessValue').textContent=b>=1000?(b/1000).toFixed(b%1000?1:0)+' kHz':b+' Hz';
    by('gwPatchAttackValue').textContent=by('gwPatchAttack').value+' ms';by('gwPatchReleaseValue').textContent=by('gwPatchRelease').value+' ms';
    by('gwPatchEchoValue').textContent=by('gwPatchEcho').value+'%';by('gwPatchVolumeValue').textContent=by('gwPatchVolume').value+'%';
  }
  function setStatus(msg){const e=by('gwInstStatus'),d=by('gwInstDrumStatus');if(e)e.textContent=msg;if(d)d.textContent=msg;}
  function renderGroups(){const box=by('gwInstGroups');box.innerHTML='';GROUPS.forEach(([id,label])=>{const b=document.createElement('button');b.type='button';b.className='gw-inst-group';b.textContent=label;b.dataset.group=id;b.setAttribute('aria-pressed',String(state.group===id));b.onclick=()=>{state.group=id;renderGroups();renderPicks();};box.appendChild(b);});}
  function renderPicks(){
    const picks=by('gwInstPicks'), isDrums=state.group==='drums', workbench=by('gwInstWorkbench');by('gwInstPickSection').hidden=isDrums;by('gwInstDrumSection').hidden=!isDrums;workbench.hidden=false;workbench.classList.toggle('drum-mode',isDrums);
    if(isDrums){const box=by('gwInstDrumPicks');box.innerHTML='';DRUMS.forEach(d=>{const b=document.createElement('button');b.type='button';b.className='gw-inst-drum';b.innerHTML='<i class="fa-solid '+d.icon+'" aria-hidden="true"></i> ';b.append(d.name);b.onclick=()=>playDrum(d);box.appendChild(b);});return;}
    picks.innerHTML='';const list=state.group==='all'?INSTRUMENTS:INSTRUMENTS.filter(i=>i.group===state.group);
    list.forEach(ins=>{const b=document.createElement('button');b.type='button';b.className='gw-inst-pick';b.setAttribute('aria-pressed',String(state.instrument===ins.name));b.innerHTML=`<span class="gw-inst-icon"><i class="fa-solid ${ins.icon}" aria-hidden="true"></i></span><span><strong></strong><small>${ins.group}</small></span>`;b.querySelector('strong').textContent=ins.name;b.title=ins.desc;b.onclick=()=>{state.instrument=ins.name;renderPicks();updateActiveInstrument();prepareInstrument(ins.name);setStatus(ins.name+' selected. Tap a note to hear it.');};picks.appendChild(b);});
  }
  function updateActiveInstrument(){const i=currentInstrument();by('gwInstActiveName').textContent=i.name;by('gwInstActiveDesc').textContent=i.desc;document.querySelectorAll('.gw-inst-pick').forEach(b=>b.setAttribute('aria-pressed',String(b.querySelector('strong')?.textContent===i.name)));}
  function renderKeyboard(){
    const root=+by('gwInstRange').value, box=by('gwInstKeyboard');box.innerHTML='';state.low=root;
    for(let n=0;n<24;n++){const midi=root+n, pc=n%12, octave=Math.floor(midi/12)-1;const b=document.createElement('button');b.type='button';b.className='gw-inst-note'+([1,3,6,8,10].includes(pc)?' sharp':'');b.dataset.midi=String(midi);b.innerHTML=`${NOTES[pc]}${octave}<span>${Math.round(440*Math.pow(2,(midi-69)/12))} Hz</span>`;b.title=`Play ${NOTES[pc]}${octave}`;b.onclick=()=>{state.lastMidi=midi;playInstrumentNote(midi,.52,.92);};box.appendChild(b);}
  }
  function getContext(){let ac=window.Engine?.audioCtx;if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();if(window.Engine)window.Engine.audioCtx=ac;}if(ac.state==='suspended')ac.resume().catch(()=>{});return ac;}
  function trackName(name){const el=by(name==='melody'?'gwTrackLead':name==='bass'?'gwTrackBass':'gwTrackChords');return el?.value|| (name==='bass'?'Bass':name==='melody'?'Synth Lead':'Electric Piano');}
  function connectEcho(ctx,source,destination,startAt,duration,release,amount){
    const echo=Math.max(0,Math.min(.5,Number(amount)||0));if(echo<=.005)return;
    const delay=ctx.createDelay(1),wet=ctx.createGain();delay.delayTime.setValueAtTime(.22,startAt);wet.gain.setValueAtTime(echo*.55,startAt);source.connect(delay);delay.connect(wet);wet.connect(destination);
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(Offline&&ctx instanceof Offline)return;
    state.nodes.add(delay);state.nodes.add(wet);const cleanupAfter=Math.max(0,startAt-ctx.currentTime)*1000+(duration+release+.55)*1000;
    setTimeout(()=>{try{source.disconnect(delay);delay.disconnect();wet.disconnect();}catch{}state.nodes.delete(delay);state.nodes.delete(wet);},Math.max(250,cleanupAfter));
  }
  function scheduleVoice(ctx,midi,startAt,duration,velocity,destination,instrumentName,patchOverride){
    const ins=INSTRUMENTS.find(i=>i.name===instrumentName)||currentInstrument(), patch=patchOverride||currentPatch();
    const f=440*Math.pow(2,(midi-69)/12), attack=Math.max(.004,(patch.attack/1000)*(ins.attack||1)), release=Math.max(.045,(patch.release/1000)*(ins.pluck?.78:1));
    const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(Math.max(300,Math.min(16000,patch.brightness)),startAt);filter.Q.setValueAtTime(ins.name==='Electric Guitar'?1.6:.7,startAt);
    const amp=ctx.createGain(), maxAmp=Math.max(.0001,(patch.volume/100)*.43*Math.max(0,Math.min(1.25,velocity)));
    amp.gain.setValueAtTime(.0001,startAt);amp.gain.exponentialRampToValueAtTime(maxAmp,startAt+attack);
    if(ins.pluck){amp.gain.exponentialRampToValueAtTime(Math.max(.0001,maxAmp*.28),startAt+attack+Math.max(.07,Math.min(.3,duration*.48)));amp.gain.exponentialRampToValueAtTime(.0001,startAt+duration+release);}
    else {const sustain=Math.max(.0001,maxAmp*(ins.name==='Synth Pad'?.7:ins.name==='Organ'?.88:.62));amp.gain.exponentialRampToValueAtTime(sustain,startAt+attack+Math.min(.08,duration*.25));amp.gain.setValueAtTime(sustain,startAt+duration);amp.gain.exponentialRampToValueAtTime(.0001,startAt+duration+release);}
    filter.connect(amp);amp.connect(destination);
    connectEcho(ctx,amp,destination,startAt,duration,release,(patch.echo||0)/100);
    const oscs=[];ins.partials.forEach((partial,idx)=>{const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=ins.wave;osc.frequency.setValueAtTime(f*(idx===0?1:(idx+1)),startAt);if(ins.name==='Steel Drum'&&idx>0)osc.detune.setValueAtTime(idx*3,startAt);gain.gain.value=partial/(idx===0?1:Math.max(1,idx*1.15));osc.connect(gain);gain.connect(filter);osc.start(startAt);const end=startAt+duration+release+.12;osc.stop(end);oscs.push(osc);state.nodes.add(osc);osc.onended=()=>state.nodes.delete(osc);});
    return oscs;
  }
  function playNote(midi,duration=.5,velocity=.9,when=null,insName=null,destination=null,patch=null){const ac=getContext(),t=when==null?ac.currentTime+.015:when;return scheduleVoice(ac,midi,t,duration,velocity,destination||ac.destination,insName||state.instrument,patch||currentPatch());}
  const SAMPLE_ROOT=(location.protocol==='file:'?'lib/music/instruments':'https://unpkg.com/scratch-vm@4.8.115/src/extensions/scratch3_music/assets/instruments'); /* Claude (28 Oct): desktop build uses the local copies in lib/music (offline); website still uses unpkg. 9 Dec: 4.8.115 = the last BSD-3-Clause scratch-vm; its music samples are byte-identical to 5.0.238 (AGPL-3.0) */
  let gwSamplesJs=null; const gwLoadSamplesJs=()=>gwSamplesJs||(gwSamplesJs=new Promise((ok,no)=>{if(window.GW_MUSIC_SAMPLES)return ok();const sc=document.createElement('script');sc.src='lib/music/samples.js';sc.onload=()=>ok();sc.onerror=()=>no(new Error('samples.js missing'));document.head.appendChild(sc);}));
  const gwGetBytes=async(url,signal)=>{ if(location.protocol==='file:'){ await gwLoadSamplesJs(); const folder=url.split('/').slice(-2,-1)[0], b64=window.GW_MUSIC_SAMPLES?.[folder]; if(!b64) throw new Error('no local sample'); const bin=atob(b64), u=new Uint8Array(bin.length); for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k); return u.buffer; }
    const r=await fetch(url,{mode:'cors',cache:'force-cache',signal}); if(!r.ok) throw new Error('http '+r.status); return r.arrayBuffer(); }; /* Claude: desktop (file://) reads the samples from lib/music/samples.js (a script loads fine from file://); website fetches from unpkg */
  const SAMPLE_PITCHES=[60], SAMPLE_PITCHES_BY_NAME={Bass:[48]}, sampleCache=new Map(), sampleLoads=new Map(); /* Claude (R4.5): scratch-vm has no 60.mp3 for bass; bass uses 48 */
  function instrumentFolder(ins){return `${ins.id}-${ins.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}`;}
  async function loadInstrumentSamples(name){
    if(sampleCache.has(name))return sampleCache.get(name);if(sampleLoads.has(name))return sampleLoads.get(name);
    const ins=INSTRUMENTS.find(i=>i.name===name);if(!ins)return new Map();
    const job=(async()=>{const found=new Map();await Promise.all((SAMPLE_PITCHES_BY_NAME[name]||SAMPLE_PITCHES).map(async pitch=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4200);try{const url=`${SAMPLE_ROOT}/${instrumentFolder(ins)}/${pitch}.mp3`,bytes=await gwGetBytes(url,controller.signal);const buffer=await getContext().decodeAudioData(bytes);let sum=0,data=buffer.getChannelData(0);for(let j=0;j<data.length;j+=Math.max(1,Math.floor(data.length/5000)))sum+=data[j]*data[j];const rms=Math.sqrt(sum/Math.max(1,Math.ceil(data.length/Math.max(1,Math.floor(data.length/5000)))));found.set(pitch,{buffer,rms:Math.max(.01,rms)});}catch{}finally{clearTimeout(timer);}}));sampleCache.set(name,found);return found;})();sampleLoads.set(name,job);const result=await job;sampleLoads.delete(name);return result;
  }
  function scheduleSample(ctx,midi,startAt,duration,velocity,destination,instrumentName,patchOverride){
    const bank=sampleCache.get(instrumentName);if(!bank?.size)return scheduleVoice(ctx,midi,startAt,duration,velocity,destination,instrumentName,patchOverride);
    let picked=null,dist=Infinity;for(const [pitch,item] of bank){const d=Math.abs(pitch-midi);if(d<dist){picked={pitch,...item};dist=d;}}
    if(!picked)return scheduleVoice(ctx,midi,startAt,duration,velocity,destination,instrumentName,patchOverride);
    const p=patchOverride||currentPatch(),src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),ins=INSTRUMENTS.find(i=>i.name===instrumentName)||currentInstrument(),attack=Math.max(.004,(p.attack/1000)*(ins.attack||1)),release=Math.max(.045,(p.release/1000)*(ins.pluck?.78:1));
    src.buffer=picked.buffer;src.playbackRate.setValueAtTime(Math.pow(2,(midi-picked.pitch)/12),startAt);filter.type='lowpass';filter.frequency.setValueAtTime(Math.max(300,Math.min(16000,p.brightness)),startAt);filter.Q.value=.7;
    const normalized=Math.max(.55,Math.min(2.5,.11/picked.rms)),peak=Math.max(.0001,(p.volume/100)*.25*Math.max(0,Math.min(1.25,velocity))*normalized);
    amp.gain.setValueAtTime(.0001,startAt);amp.gain.exponentialRampToValueAtTime(peak,startAt+attack);amp.gain.setValueAtTime(peak,startAt+Math.max(attack+.005,duration));amp.gain.exponentialRampToValueAtTime(.0001,startAt+duration+release);
    src.connect(filter);filter.connect(amp);amp.connect(destination);
    connectEcho(ctx,amp,destination,startAt,duration,release,(p.echo||0)/100);
    src.start(startAt);src.stop(startAt+duration+release+.08);state.nodes.add(src);src.onended=()=>state.nodes.delete(src);return [src];
  }
  function scheduleInstrumentNote(ctx,midi,startAt,duration,velocity,destination,instrumentName,patchOverride){const name=instrumentName||state.instrument,bank=sampleCache.get(name);if(bank?.size)return scheduleSample(ctx,midi,startAt,duration,velocity,destination,name,patchOverride);if(!sampleCache.has(name)&&!sampleLoads.has(name))loadInstrumentSamples(name).then(found=>{if(found.size&&state.instrument===name)setStatus(`${name} Scratch samples are ready.`);});return scheduleVoice(ctx,midi,startAt,duration,velocity,destination,name,patchOverride);}
  function prepareInstrument(name){if(sampleCache.has(name))return;if(state.instrument===name)setStatus(`Preparing ${name}… notes play while the instrument loads.`);loadInstrumentSamples(name).then(bank=>{if(state.instrument===name)setStatus(bank.size?`${name} Scratch samples ready. Tap a note to play.`:`${name} ready with the local instrument voice.`);});}
  async function playInstrumentNote(midi,duration=.5,velocity=.9,when=null,insName=state.instrument,destination=null,patch=null){const ac=getContext(),t=when==null?ac.currentTime+.015:when,name=insName||state.instrument;const cached=sampleCache.get(name);if(cached?.size){scheduleSample(ac,midi,t,duration,velocity,destination||ac.destination,name,patch||currentPatch());}else{scheduleVoice(ac,midi,t,duration,velocity,destination||ac.destination,name,patch||currentPatch());if(!sampleCache.has(name))loadInstrumentSamples(name).then(bank=>{if(bank.size&&state.instrument===name)setStatus(`${name} Scratch samples ready. Tap a note to hear the sampled sound.`);});setStatus(`Playing ${NOTES[midi%12]}${Math.floor(midi/12)-1} on ${name}${cached?'':' · preparing sample bank'}.`);}}
  function scheduleDrum(ctx,drum,startAt,destination,patch){
    const p=patch||currentPatch(),vol=Math.max(.0001,(p.volume/100)*.55),name=drum.kind,attack=Math.max(.003,Math.min(.06,(p.attack||20)/1000)),tail=Math.max(.04,Math.min(.5,(p.release||280)/1000*.3));
    const out=ctx.createGain();out.gain.value=vol;out.connect(destination||ctx.destination);const echo=Math.max(0,Math.min(.5,(p.echo||0)/100));if(echo>.005){const delay=ctx.createDelay(1),wet=ctx.createGain();delay.delayTime.setValueAtTime(.22,startAt);wet.gain.value=echo*.55;out.connect(delay);delay.connect(wet);wet.connect(destination||ctx.destination);setTimeout(()=>{try{out.disconnect(delay);delay.disconnect();wet.disconnect();}catch{}},1800);}
    const dur=(({kick:.24,snare:.22,clap:.19,crash:.65,hatopen:.28,hatclosed:.075,tambourine:.22,guiro:.28,cabasa:.16,vibraslap:.26,triangle:.42})[name]||.16)+tail;
    if(['kick','bongo','conga','cowbell','wood','claves','stick','triangle','cuica','vibraslap'].includes(name)){
      const osc=ctx.createOscillator(),g=ctx.createGain();osc.type=name==='wood'||name==='claves'||name==='stick'?'triangle':'sine';const base=({kick:130,bongo:410,conga:235,cowbell:570,wood:740,claves:1600,stick:1200,triangle:1900,cuica:360,vibraslap:260})[name]||200;osc.frequency.setValueAtTime(base,startAt);if(name==='kick'||name==='bongo'||name==='conga'||name==='cuica')osc.frequency.exponentialRampToValueAtTime(Math.max(55,base*.28),startAt+dur*.7);g.gain.setValueAtTime(.0001,startAt);g.gain.exponentialRampToValueAtTime(vol,startAt+attack);g.gain.exponentialRampToValueAtTime(.0001,startAt+dur);osc.connect(g);g.connect(out);osc.start(startAt);osc.stop(startAt+dur+.02);
      if(name==='triangle'||name==='cowbell'){const o2=ctx.createOscillator(),g2=ctx.createGain();o2.type='sine';o2.frequency.value=base*1.48;g2.gain.value=vol*.35;o2.connect(g2);g2.connect(out);o2.start(startAt);o2.stop(startAt+dur*.65);}
    } else {
      const noiseLen=Math.max(1,Math.ceil(ctx.sampleRate*dur)),buffer=ctx.createBuffer(1,noiseLen,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**(name==='crash'||name==='hatopen'?.55:1.6);
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buffer;filter.type=['crash','hatopen','hatclosed','tambourine','cabasa','guiro'].includes(name)?'highpass':'bandpass';filter.frequency.value=Math.max(250,Math.min(12000,p.brightness*(name==='snare'||name==='clap'?.45:name==='guiro'?.35:1))); filter.Q.value=name==='snare'?0.7:1.1;g.gain.setValueAtTime(.0001,startAt);g.gain.exponentialRampToValueAtTime(vol,startAt+attack);g.gain.exponentialRampToValueAtTime(.0001,startAt+dur);src.connect(filter);filter.connect(g);g.connect(out);src.start(startAt);src.stop(startAt+dur+.02);
    }
    const oscLike=out;state.nodes.add(oscLike);setTimeout(()=>state.nodes.delete(oscLike),(dur+.1)*1000);
  }
  function playDrum(drum){const ac=getContext();scheduleDrum(ac,drum,ac.currentTime+.01,ac.destination);setStatus('Drum pad: '+drum.name);}
  function playChord(){const root=state.lastMidi||state.low;const ac=getContext(),t=ac.currentTime+.015;[root,root+4,root+7,root+12].forEach((m,i)=>playInstrumentNote(m,.72,.75,t+i*.012));setStatus('Playing a chord on '+currentInstrument().name+'.');}
  function playArpeggio(){const root=state.lastMidi||state.low;const ac=getContext(),t=ac.currentTime+.03;[0,4,7,12,7,4].forEach((v,i)=>playInstrumentNote(root+v,.27,.82,t+i*.19));setStatus('Playing an arpeggio.');}
  function stopAll(){state.nodes.forEach(n=>{try{n.stop?.(getContext().currentTime+.015);}catch{}try{n.disconnect?.();}catch{}});state.nodes.clear();setStatus('Stopped. Pick another note when ready.');}
  function audioBufferToWav(buffer){const ch=buffer.numberOfChannels,len=buffer.length,block=ch*2,ab=new ArrayBuffer(44+len*block),v=new DataView(ab),write=(off,s)=>{for(let i=0;i<s.length;i++)v.setUint8(off+i,s.charCodeAt(i));};write(0,'RIFF');v.setUint32(4,36+len*block,true);write(8,'WAVE');write(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,buffer.sampleRate,true);v.setUint32(28,buffer.sampleRate*block,true);v.setUint16(32,block,true);v.setUint16(34,16,true);write(36,'data');v.setUint32(40,len*block,true);let o=44;for(let i=0;i<len;i++)for(let c=0;c<ch;c++){const x=Math.max(-1,Math.min(1,buffer.getChannelData(c)[i]));v.setInt16(o,x<0?x*32768:x*32767,true);o+=2;}let bin='';const bytes=new Uint8Array(ab);for(let i=0;i<bytes.length;i+=0x8000)bin+=String.fromCharCode(...bytes.subarray(i,Math.min(bytes.length,i+0x8000)));return 'data:audio/wav;base64,'+btoa(bin);}
  async function addNoteToSprite(){
    const spr=window.Engine?.sprites?.[window.Engine?.activeSpriteIndex||0];if(!spr){setStatus('Select a Sprite first, then try again.');return;}
    const midi=state.lastMidi||state.low, rel=+by('gwPatchRelease').value/1000, dur=.85, sr=22050, frames=Math.ceil((dur+rel+.35)*sr), Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline){setStatus('WAV export is not supported in this browser.');return;}
    try{const off=new Offline(1,frames,sr),ins=currentInstrument(),p=currentPatch();scheduleInstrumentNote(off,midi,0,dur,.95,off.destination,ins.name,p);const buffer=await off.startRendering(),note=NOTES[midi%12]+(Math.floor(midi/12)-1),name=`${ins.name} ${note} · Custom`;
      const asset={name:(window.GW_UNIQUE_NAME?window.GW_UNIQUE_NAME(spr.sounds||[],name):name),assetId:`gwarp-inst-${Date.now()}`,dataFormat:'wav',dataUrl:audioBufferToWav(buffer),duration:buffer.duration,sampleRate:buffer.sampleRate,channels:buffer.numberOfChannels,generated:true,generator:'G-Warp Instrument Studio',instrument:ins.name,note,patch:p};spr.sounds=spr.sounds||[];spr.sounds.push(asset);state.lastAssetName=asset.name;window.GW_SOUND_LAB_API?.refreshSoundBlocks?.();
      const grid=by('spritesGrid');if(grid)grid.dispatchEvent(new Event('click',{bubbles:true}));
      const list=by('gwMusicSoundList');if(list){const empty=list.querySelector('.gw-sound-empty');if(empty)empty.remove();const row=document.createElement('div');row.className='gw-sound-item';row.innerHTML='<div><div class="gw-sound-title"></div><div class="gw-sound-meta"></div></div><button class="gw-sound-btn" aria-label="Play saved note"><i class="fa-solid fa-play" aria-hidden="true"></i></button><button class="gw-sound-btn" aria-label="Remove saved note">×</button>';row.querySelector('.gw-sound-title').textContent=asset.name;row.querySelector('.gw-sound-meta').textContent=`${buffer.duration.toFixed(2)}s • ${ins.name} • ${note}`;row.querySelectorAll('button')[0].onclick=()=>{const ac=getContext(),src=ac.createBufferSource();const raw=asset.dataUrl.split(',')[1],binary=atob(raw),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);ac.decodeAudioData(bytes.buffer).then(b=>{src.buffer=b;src.connect(ac.destination);src.start();}).catch(()=>{});};row.querySelectorAll('button')[1].onclick=()=>{const ix=spr.sounds.indexOf(asset);if(ix>=0)spr.sounds.splice(ix,1);row.remove();window.GW_SOUND_LAB_API?.refreshSoundBlocks?.();};list.prepend(row);}
      setStatus(`Saved “${asset.name}” to ${spr.name}'s sounds. It is now available in the Sound blocks.`);if(typeof window.GW?.toast==='function')window.GW.toast('Custom instrument note added to Sprite Sounds');
    }catch(e){console.error('[Instrument Studio export]',e);setStatus('Could not render this note. Try another browser or a shorter release.');}
  }
  function randomize(){by('gwPatchBrightness').value=String(1800+Math.round(Math.random()*9800));by('gwPatchAttack').value=String(4+Math.round(Math.random()*230));by('gwPatchRelease').value=String(80+Math.round(Math.random()*1000));by('gwPatchEcho').value=String(Math.round(Math.random()*42));updateSliderLabels();setStatus('New tone settings ready — tap the keys to compare.');}
  function buildTrackOptions(){[['gwTrackLead','Synth Lead'],['gwTrackBass','Bass'],['gwTrackChords','Piano']].forEach(([id,def])=>{const select=by(id);select.innerHTML='';INSTRUMENTS.forEach(i=>{const o=document.createElement('option');o.value=i.name;o.textContent=i.name;select.appendChild(o);});select.value=def;select.addEventListener('change',()=>prepareInstrument(select.value));});}
  function classifyBlock(block){
    if(!block?.classList?.contains('scratch-block'))return;
    block.classList.remove('gw-stack-block','gw-hat-block','gw-cap-block','gw-reporter-block','gw-boolean-block');
    const type=block.dataset.type||'';
    if(['repeat','forever','if','if_else','repeat_until','define_custom'].includes(type)||block.classList.contains('block-c-shape')){const header=block.querySelector('.block-c-header');if(header)block.style.setProperty('--gw-block-connector-color',getComputedStyle(header).backgroundColor);block.title='C-block: connect above or below; drop other blocks inside the open middle.';return;}
    const hats=['when_flag','when_key','when_clicked','when_stage_clicked','when_broadcast','when_clone','when_backdrop']; // 1 Dec (Episode 5.1): "when backdrop switches to" was drawn as a stack block
    const booleans=['op_gt','op_lt','op_contains','op_eq','op_and','op_or','op_not','touching_pointer','touching_sprite','touching_color','color_touching','key_pressed','mouse_down','list_contains','tile_is_solid','touching_tile'];
    const reporters=['list_itemnum','op_mathop','current_part','days_since_2000','backdrop_number','backdrop_name','list_contents','x_position','y_position','direction','costume_number','costume_name','size_reporter','volume_reporter','get_var','op_add','op_sub','op_mul','op_div','op_mod','op_round','op_abs','op_join','op_length','op_letter','op_random','list_item','list_length','timer','current_time','distance_to','sprite_prop','mouse_x','mouse_y','tile_at','behavior_get_attr','behavior_event_actor_name','behavior_event_tile'];
    /* 22 Nov (Claude): answer, username, the camera reporters, My Block inputs and extension reporters / booleans were drawn
       as STACK blocks (notches + "connect it above or below"). They are round (or pointy) like in Scratch now. */
    const bt=String(block.dataset.blockType||'').toLowerCase();
    if(bt==='boolean'){block.classList.add('gw-boolean-block');block.title='Boolean block: returns true or false.';return;}
    if(bt==='reporter'||['answer','username','get_param','cam_x','cam_y','cam_dir','cam_zoom'].includes(type)){block.classList.add('gw-reporter-block');block.title='Reporter block: gives a value to another block.';return;}
    if(bt==='hat'||bt==='event'){block.classList.add('gw-hat-block');block.title='Hat block: starts a script.';return;}
    if(hats.includes(type)){block.classList.add('gw-hat-block');block.title='Hat block: starts a script.';return;}
    if(booleans.includes(type)){block.classList.add('gw-boolean-block');block.title='Boolean block: returns true or false.';return;}
    if(reporters.includes(type)){block.classList.add('gw-reporter-block');block.title='Reporter block: gives a value to another block.';return;}
    if(type==='stop' && (block.querySelector('select')?.value||'all')==='all'){block.classList.add('gw-cap-block');block.title='Stop-all cap block: ends the script stack.';return;}
    block.classList.add('gw-stack-block');/* v15.70.15: an extension block keeps its own tooltip ("Pen: erase all") - it was lost after every Undo */if(type!=='ext_cmd'||!block.title)block.title='Stack block: connect it above or below another action.';
  }
  function classifyAll(){document.querySelectorAll('.scratch-block').forEach(classifyBlock);}
  function wire(){
    buildTrackOptions();renderGroups();renderPicks();renderKeyboard();updateActiveInstrument();updateSliderLabels();['Synth Lead','Bass','Piano'].forEach(prepareInstrument);
    ['gwPatchBrightness','gwPatchAttack','gwPatchRelease','gwPatchEcho','gwPatchVolume'].forEach(id=>by(id).addEventListener('input',updateSliderLabels));
    by('gwInstRange').addEventListener('change',()=>{renderKeyboard();setStatus('Note range changed.');});
    by('gwInstChord').onclick=playChord;by('gwInstArp').onclick=playArpeggio;by('gwInstStop').onclick=stopAll;by('gwInstRandomize').onclick=randomize;by('gwInstAddSound').onclick=addNoteToSprite;
    document.querySelectorAll('[data-type="stop"] select').forEach(s=>s.addEventListener('change',()=>classifyBlock(s.closest('.scratch-block'))));
    classifyAll();const shapeObserver=new MutationObserver(muts=>muts.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){classifyBlock(n);n.querySelectorAll?.('.scratch-block').forEach(classifyBlock);}})));shapeObserver.observe(document.body,{childList:true,subtree:true});
    // Keep the advanced section tucked away on first open; users can expand it when ready.
    const advanced=by('gwGenBody'),toggle=by('gwGenToggle');if(advanced&&toggle&&!advanced.dataset.gw156Default){advanced.hidden=true;advanced.dataset.gw156Default='1';toggle.innerHTML='<i class="fa-solid fa-chevron-right"></i>';}
    const oldStyle=by('gwMusicStyle');if(oldStyle&&!oldStyle.value)oldStyle.value='lofi';
    if(window.GW_BUILD&&document.title!==window.GW_BUILD.title)document.title=window.GW_BUILD.title;
  }
  window.GW_INSTRUMENT_STUDIO={instruments:INSTRUMENTS,drums:DRUMS,scheduleVoice,scheduleInstrumentNote,loadInstrumentSamples,playNote,playInstrumentNote,playDrum,trackInstrument:trackName,stopAll,getPatch:currentPatch,currentInstrument:()=>state.instrument};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{initMarkup();wire();},{once:true});else{initMarkup();wire();}
})();
