const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('dist/index.html', 'utf8');
// The published script itself: run `npm run build` first.
const script = html.split('<script type="module">')[1].split('</script>')[0];
let memory = null;const preferences = new Map();
function boot(){
  const nodes = new Map(), handlers = {};
  const document = {getElementById(){return null},querySelector(id){if(!nodes.has(id))nodes.set(id,{open:false,innerHTML:'',textContent:'',addEventListener(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)},addEventListener(name,fn){handlers[name]=fn}};
  const context=vm.createContext({document,navigator:{},window:{},MutationObserver:class{observe(){}},localStorage:{getItem(key){return key==='retaliation-prototype-v1'?memory:preferences.get(key)||null},setItem(key,value){if(key==='retaliation-prototype-v1')memory=value;else preferences.set(key,value)}},Blob,URL,setTimeout,clearTimeout,console});
  vm.runInContext(script,context);
  return {run:code=>vm.runInContext(code,context),fire:(name,event)=>handlers[name]?.(event),click:a=>handlers.click({target:{closest(){return{dataset:{a}}}}})};
}
let app=boot(),run=app.run;
// Check full variant frequencies against the pinned source, not just deck totals.
const source=fs.readFileSync('data/nemesis-retaliation-data/README.md','utf8');
function rows(heading){return source.split(heading)[1].split('\n#')[0].split('\n').filter(l=>l.startsWith('|')).slice(2).map(l=>l.slice(1,-1).split('|').map(c=>c.trim()))}
function frequencies(values){const counts={};for(const value of values)counts[value]=(counts[value]||0)+1;return counts}
const actual=JSON.parse(run('JSON.stringify(CATALOG)'));
const expectedAttacks=[];
for(const [title,effect,count] of rows('### 20 Primeblood Attack cards')){
 const effects={};for(const line of effect.replaceAll('**','').split('<br>')){if(line.includes(': ')){const [types,text]=line.split(': ');for(const type of types.split(', '))effects[type]=text}else for(const type of ['Adult','Drone','Queen'])effects[type]=line}
 const key=JSON.stringify([title,...['Adult','Drone','Queen'].map(k=>effects[k])]);for(let i=0;i<Number(count);i++)expectedAttacks.push(key);
}
assert.deepEqual(frequencies(actual.attack.map(c=>JSON.stringify([c.title,...['Adult','Drone','Queen'].map(k=>c.effects[k])]))),frequencies(expectedAttacks));
const expectedQueen=[];for(const [extra,effect,count] of rows('### 12 Primeblood Queen Health cards'))for(let i=0;i<Number(count);i++)expectedQueen.push(JSON.stringify([Number(extra),effect]));
assert.deepEqual(frequencies(actual.queen.map(c=>JSON.stringify([c.extra,c.text]))),frequencies(expectedQueen));
assert.equal(run('MANUAL_EXAMPLES.filter(c=>c.cardId||c.id).length'),64,'Complete component reference');
run(`
if(!valid(s))throw Error('Invalid starting state');
if(CATALOG.event.length!==20||CATALOG.attack.length!==20||CATALOG.explore.length!==12||CATALOG.queen.length!==12)throw Error('Deck counts');
if(CATALOG.event.find(c=>c.title==='Damage').roomMovement)throw Error('Damage room movement');
if(CATALOG.event.find(c=>c.title==='Rise of the Machine').main.includes('Fire'))throw Error('Old Robot effect');
if(CATALOG.queen.find(c=>c.effect==='malfunction').text.includes('Corridor'))throw Error('Old Queen effect');
if(CATALOG.attack.filter(c=>c.title==='Deadly Claws').some(c=>!c.effects.Drone.includes('Otherwise, gain 2 Serious Wounds')))throw Error('Old Claws effect');
if(CATALOG.attack.filter(c=>c.title==='Fury').some(c=>!c.effects.Queen.includes('in your Room')))throw Error('Fury scope');
if(CATALOG.event.filter(c=>c.reshuffle).length!==2||CATALOG.attack.filter(c=>c.reshuffle).length!==1||CATALOG.explore.filter(c=>c.remove).length!==3)throw Error('Special counts');
function first(kind,id){s.decks[kind]=[id,...s.decks[kind].filter(x=>x!==id)]}
function reset(){s=fresh();undoStack=[]}
reset();first('explore','explore-real-0');draw('explore');s.result.ignoreHazard=true;const beforeBag=JSON.stringify(s.bag);resolveExplorationEntrance();if(s.result.kind!=='explore'||JSON.stringify(s.bag)!==beforeBag)throw Error('Ignored entrance consumed bag');
reset();first('explore','explore-real-4');draw('explore');s.result.ignoreHazard=true;Math.random=()=>.99;resolveExplorationEntrance();if(s.result.kind!=='noise'||!s.result.text.includes('ignored'))throw Error('Nested Hazard not ignored');finishResult();if(s.result.kind!=='explore'||s.noiseDialog)throw Error('Did not return to Exploration');
reset();first('attack','attack-real-17');draw('attack','Adult');if(s.decks.attack.length!==20||s.discards.attack.length!==0)throw Error('Miss reshuffle');finishResult();
reset();openAttack();const attackOrder=JSON.stringify(s.decks.attack);cancelAttack();if(JSON.stringify(s.decks.attack)!==attackOrder)throw Error('Prevention consumed card');
reset();first('explore','explore-real-8');draw('explore');
`);
run(`const explorationView=explorationReveal(s.result,s);if(!explorationView.includes('Perimeter Security Device:')||!explorationView.includes('Exploring Drone or Exploration Robot:')||/data-a="(?:perimeter|skipentrance)/.test(explorationView))throw Error('Exploration exceptions must be text only');`);
app.click('done');
run(`if(!s.removed.includes('explore-real-8')||s.result)throw Error('Skipped entrance must retain permanent removal');`);
const before=run('JSON.stringify({decks:s.decks,discards:s.discards,removed:s.removed,bag:s.bag,result:s.result})');
app=boot();run=app.run;
assert.equal(run('JSON.stringify({decks:s.decks,discards:s.discards,removed:s.removed,bag:s.bag,result:s.result})'),before,'Reload preserves progress and options');
run(`if(!valid(s))throw Error('Invalid persisted state');`);
console.log('Passed: deck counts and changed effects; discovery Hazard suppression; exploration removal; interruption return; reshuffle; prevention; saved-game reload.');
run(`
Math.random=()=>.999;
s=fresh();undoStack=[];
if(s.bag[1]!=='larva-5'||s.bag[3]!=='adult-15')throw Error('Setup not selecting across entire reserves');
if(TOKEN_CATALOG.filter(t=>t.type==='Drone'&&t.back==='1+1').length!==2||TOKEN_CATALOG.filter(t=>t.type==='Drone'&&t.back==='2+1').length!==4||TOKEN_CATALOG.filter(t=>t.type==='Drone'&&t.back==='3+1').length!==2)throw Error('Drone distribution differs from source');
const originalShuffle=shuffle;
shuffle=()=>{throw Error('Redundant shuffle during pool selection')};
const beforeDrone=[...s.reserve.Drone],beforeBag=[...s.bag];
addFromReserve('Drone',2);
if(JSON.stringify(s.bag.slice(-2))!==JSON.stringify([beforeDrone.at(-1),beforeDrone.at(-2)]))throw Error('Reserve additions not randomly selected without replacement');
if(s.reserve.Drone.length!==beforeDrone.length-2||new Set(s.bag).size!==s.bag.length)throw Error('Duplicate/lost token');
const chosen=s.bag.at(-1);resolveToken('Noise marker');
if(s.result.tokenId!==chosen||s.bag.includes(chosen)||!s.reserve.Drone.includes(chosen))throw Error('Bag draw not randomly selected or returned');
if(!valid(s))throw Error('Token conservation after random selection');
finishResult();
const baseline=copy(s),size=s.bag.length;
for(let i=0;i<size;i++){
 s=copy(baseline);const wanted=s.bag[i];Math.random=()=>(i+.5)/size;resolveToken('Noise marker');
 if(s.result.tokenId!==wanted)throw Error('Bag position not eligible: '+i);
 if(!valid(s))throw Error('Draw changed inventory');
}
const shortPool=['a','b'];const picked=takeRandomTokens(shortPool,5);
if(picked.length!==2||new Set(picked).size!==2||shortPool.length)throw Error('Reserve exhaustion not safe');
shuffle=originalShuffle;
`);
console.log('Passed: source Drone counts, random setup/reserve selection without replacement, every bag position eligible, no redundant shuffles, inventory conservation.');
run(`
const displayState={resolutionStack:[]};
const adultView=noiseTokenReveal({kind:'token',type:'Noise marker',tokenId:'adult-0',back:'3',text:'Place 3 Adults in the corridor. Token back: 3. Token returned to its reserve pile.'},displayState);
if(!adultView.includes('Place 3 Adults in the corridor.')||adultView.includes('Token back:')||adultView.includes('returned to its reserve')||adultView.includes('data-a="attack"'))throw Error('Corridor placement clutter or inappropriate attack action');
const queenView=noiseTokenReveal({kind:'token',type:'Noise marker',tokenId:'queen-0',queenActivated:true,text:'Activate the Queen:'},displayState);
if(!queenView.includes('data-a="typedhazard:Queen"'))throw Error('Queen activation missing attack action');
const placedQueen=noiseTokenReveal({kind:'token',type:'Noise marker',tokenId:'queen-0',queenActivated:false,text:'Place the Queen in the corridor.'},displayState);
if(placedQueen.includes('data-a="attack"')||!placedQueen.includes('Place the Queen in the corridor.'))throw Error('Placed Queen treated as activation');
`);
console.log('Passed: corridor placement emphasis, hidden token metadata, attack action only for Queen activation.');
run(`
s=fresh();undoStack=[];s.result={kind:'token',type:'Hazard',tokenId:'adult-0',title:'Adult token',back:'2',text:'Place 1 Adult in the room.'};s.page='result';
if(!hazardTokenReveal(s.result,s).includes('typedhazard:Adult'))throw Error('Missing typed Adult attack');
typedHazardAttack('Adult');if(s.result.kind!=='attack'||s.result.type!=='Adult')throw Error('Typed attack did not draw Adult effect');finishResult();if(s.result.kind!=='token')throw Error('Typed attack parent lost');
const larva=hazardTokenReveal({kind:'token',type:'Hazard',tokenId:'larva-0',title:'Larva token',text:'Place 1 Larva in the room.'},s);if(!larva.includes('Gain 1 Contamination')||larva.includes('typedhazard:Larva'))throw Error('Larva must use special instructions');
const queen=hazardTokenReveal({kind:'token',type:'Hazard',tokenId:'queen-0',title:'Queen token',queenActivated:false,text:'Place the Queen in the room.'},s);if(!queen.includes('typedhazard:Queen'))throw Error('Placed Queen attack missing');
`);
run(`s=fresh();undoStack=[];s.phase=2;s.page='flow';draw('event');const eventDeckAfter=JSON.stringify(s.decks.event),eventDiscardAfter=JSON.stringify(s.discards.event);s.result=null;s.page='flow';draw('event');if(JSON.stringify(s.decks.event)!==eventDeckAfter||JSON.stringify(s.discards.event)!==eventDiscardAfter)throw Error('Second Event drawn in same round');if(!screenHTML(s).includes('<button disabled>Event received</button>'))throw Error('Event drawn status missing');`);
run(`s=fresh();undoStack=[];const recoveryDecks=JSON.stringify(s.decks);manualBagDraw();if(!valid(s)||s.result.kind!=='manualtoken'||JSON.stringify(s.decks)!==recoveryDecks)throw Error('Recovery draw changed decks or invalidated inventory');if(inventoryHTML().includes('data-a="manualbag"'))throw Error('Removed manual draw control still visible');finishResult();if(s.result)throw Error('Recovery draw did not return');`);
run(`
s=fresh();undoStack=[];s.phase=2;s.page='flow';draw('event');const parentEvent=s.result.cardId;Math.random=()=>.99;noise();s.result.inlineNoise=true;s.result.flowSteps=[];if(s.result.value!=='Hazard'||s.result.flowSteps.length)throw Error('Hazard must wait for token button');const depth=s.resolutionStack.length;
const adult=s.bag.find(id=>TOKENS[id].type==='Adult');s.bag=[adult,...s.bag.filter(id=>id!==adult)];Math.random=()=>0;inlineNoiseToken('Hazard');if(s.result.flowSteps.length!==1||s.result.flowSteps[0].tokenId!==adult||s.resolutionStack.length!==depth)throw Error('Token did not stay inline');inlineNoiseToken('Hazard');if(s.result.flowSteps.length!==1)throw Error('Repeated Hazard draw');const attacksBefore=s.decks.attack.length;inlineNoiseAttack('Adult',0);if(!s.result.flowSteps[0].inlineAttack||s.resolutionStack.length!==depth)throw Error('Attack did not stay inline');const cardsAfter=JSON.stringify(s.decks.attack);inlineNoiseAttack('Adult',0);if(JSON.stringify(s.decks.attack)!==cardsAfter)throw Error('Repeated inline attack');if(!valid(s))throw Error('Inline flow invalid save');persist();finishResult();if(s.result.cardId!==parentEvent)throw Error('Event not restored');
`);
console.log('Passed: button-triggered inline Hazard/token/attack, repeat guards, constant interruption depth, saved-state validation and Event return.');
run(`s=fresh();undoStack=[];s.decks.attack=['attack-real-0',...s.decks.attack.filter(id=>id!=='attack-real-0')];openAttack();`);
const selectionDeckBefore=run('JSON.stringify(s.decks.attack)');
app.click('selectattacker:Adult');app.click('selectattacker:Drone');
assert.equal(run('JSON.stringify(s.decks.attack)'),selectionDeckBefore,'Changing type must not draw');
app.click('confirmattack');
run(`if(s.result.kind!=='attack'||s.result.type!=='Drone')throw Error('Explicit draw did not use selected type');finishResult();s=fresh();undoStack=[];Math.random=()=>0;noise();s.result.inlineNoise=true;s.result.flowSteps=[];openAttack();`);
const inlineDeckBefore=run('JSON.stringify(s.decks.attack)');
app.click('selectinline:Queen');
assert.equal(run('JSON.stringify(s.decks.attack)'),inlineDeckBefore,'Inline selection must not draw');
app.click('confirminline');
run(`if(s.result.flowSteps.length!==1||s.result.flowSteps[0].type!=='Queen')throw Error('Inline draw did not use selection');`);
const inlineAfter=run('JSON.stringify(s.decks.attack)');app.click('confirminline');assert.equal(run('JSON.stringify(s.decks.attack)'),inlineAfter,'Double confirmation must not draw again');
console.log('Passed: standalone and inline selection do not draw; confirmation uses selection and blocks double draw.');
run(`s=fresh();undoStack=[];s.phase=2;s.page='flow';draw('event');const separateEvent=s.result.cardId;Math.random=()=>.99;noise();if(s.result.inlineNoise||s.result.kind!=='noise')throw Error('Noise still inline');const separateAdult=s.bag.find(id=>TOKENS[id].type==='Adult');s.bag=[separateAdult,...s.bag.filter(id=>id!==separateAdult)];Math.random=()=>0;hazard();if(s.result.kind!=='token')throw Error('No separate token result');typedHazardAttack('Adult');if(s.result.kind!=='attack')throw Error('No separate attack result');finishResult();if(s.result.kind!=='token')throw Error('Attack did not return to token');if(!valid(s))throw Error('Hazard token save invalid');finishResult();if(s.result?.cardId!==separateEvent||s.noiseDialog)throw Error('Hazard token did not return straight to Event');`);
run(`
s=fresh();undoStack=[];s.phase=2;s.page='flow';draw('event');const recoveryEvent=s.result.cardId;Math.random=()=>0;noise();openAttack();chooseAttacker('Adult');confirmAttackSelection();const pausedCard=s.result.cardId;const pausedDecks=JSON.stringify(s.decks),pausedBag=JSON.stringify(s.bag),pausedDepth=s.resolutionStack.length;
page('home');if(!screenHTML(s).includes('Resume report')||s.result.cardId!==pausedCard||JSON.stringify(s.decks)!==pausedDecks||JSON.stringify(s.bag)!==pausedBag||s.resolutionStack.length!==pausedDepth)throw Error('Leaving for home changed game progress');page('result');if(!valid(s))throw Error('Paused dialog state invalid');finishResult();if(s.result.kind!=='noise')throw Error('Paused attack lost noise parent');finishResult();if(s.result.cardId!==recoveryEvent)throw Error('Paused dialog lost Event parent');
`);
console.log('Passed: leaving an unfinished effect for home and resuming it preserve cards, bag, result and return path.');

// Physical noise die uses the existing room/corridor resolutions without rolling in-app.
run(`
s=fresh();undoStack=[];Math.random=()=>0;
const adultId=Object.keys(TOKENS).find(id=>TOKENS[id].type==='Adult');
s.bag=[adultId];manualHazard();if(s.result.kind!=='token'||s.result.type!=='Hazard'||!s.noiseDialog||s.resolutionStack.length!==1||!screenHTML(s).includes('Adult attacks'))throw Error('Manual Hazard attacker');
typedHazardAttack('Adult');if(s.result.kind!=='attack'||s.result.type!=='Adult')throw Error('Wrong manual Hazard attack');
finishResult();finishResult();if(s.page!=='home'||s.result||s.noiseDialog||s.resolutionStack.length)throw Error('Manual Hazard did not return');
s=fresh();undoStack=[];Math.random=()=>0;s.bag=[adultId];token();if(s.result.type!=='Noise marker'||!screenHTML(s).includes('in the corridor.'))throw Error('Manual corridor spawn');
`);
console.log('Passed: physical die Hazard draws at once, typed attack and direct return; manual corridor spawn.');

// New-game setup is a valid saved screen, with player-count-specific bag guidance.
run(`s=fresh(4);s.page='setup';if(!valid(s))throw Error('Setup save invalid');if(!screenHTML(s).includes('7 random Adult tokens'))throw Error('Setup bag count');if(!screenHTML(s).includes('Setup complete'))throw Error('Setup completion missing');persist();`);
app=boot();run=app.run;
assert.equal(run('s.page'),'setup');
assert(!html.includes("['⬡','Draw spawning Intruders'"));
assert(html.includes('id="side-menu"'));
assert(html.indexOf('id="stats"')>html.indexOf('id="side-menu"'));
console.log('Passed: setup screen saved/reloaded, correct bag count, duplicate spawn removed, inventory moved into menu.');

assert.equal(run('ROOM_REFERENCE.length'),26);
assert.equal(run("OBJECTIVE_REFERENCE.filter(x=>x.group===\'Mission Task\').length"),8);
assert.equal(run("OBJECTIVE_REFERENCE.filter(x=>x.group===\'Solo/Coop Objective\').length"),12);
assert(run("referenceHTML('rooms')").includes('Technical Corridor Entrance'));
assert(run("referenceHTML('objectives')").includes('Official Order'));
console.log('Passed: room and Objective references include border rooms, room overlay, Mission Tasks and Solo/Coop.');
assert(run("referenceHTML('rooms')").includes('Always Secured is permanent'));
assert(run("referenceHTML('rooms')").includes('General room rules'));
assert(run("referenceHTML('rooms')").includes('You cannot use the Drilling Station'));
assert(run("referenceHTML('objectives')").includes('Ignore closed Doors and Intruders'));
assert(run("referenceHTML('objectives')").includes('Closedown and Shutdown cannot'));
console.log('Passed: official-sheet clarifications and FAQ room notes are rendered with source labels.');

run(`
const rotationGame=JSON.stringify(s);diagramAngle=0;gyroEnabled=false;
rotateDiagram(90);if(diagramAngle!==90||gyroEnabled)throw Error('Manual right rotation');
rotateDiagram(-180);if(diagramAngle!==270)throw Error('Manual left wrap');
if(JSON.stringify(s)!==rotationGame)throw Error('Display rotation changed game');
if(headingFromEvent({webkitCompassHeading:30},90)!==120||headingFromEvent({alpha:30})!==330||headingFromEvent({})!==null)throw Error('Sensor heading conversion');
gyroEnabled=true;gyroHeading=350;calibrateDiagramNorth();if(gyroNorth!==350||diagramAngle!==0)throw Error('North calibration');
onDiagramOrientation({webkitCompassHeading:10});if(diagramAngle!==355)throw Error('Short path through North');
lockDiagram();if(gyroEnabled||gyroWanted||gyroNorth!==350)throw Error('Gyro lock lost calibration');
if(JSON.stringify(s)!==rotationGame)throw Error('Gyro changed game');
persist();
`);
console.log('Passed: manual rotation, angle wrap, compass/relative headings, calibration, smoothing and lock preserve game state.');

run(`s=fresh();gyroEnabled=true;gyroWanted=true;gyroHeading=123;calibrateDiagramNorth();saveGyroPreferences();const priorNorth=gyroNorth;draw('explore');finishResult();draw('explore');if(!gyroEnabled||gyroNorth!==priorNorth)throw Error('Gyro reset across cards');document.hidden=true;`);
app.fire('visibilitychange',{});
assert.equal(run('gyroWanted && gyroEnabled && gyroNorth===123'),true);
app=boot();run=app.run;
assert.equal(run('gyroWanted && gyroNorth===123'),true,'Gyro preference and North survive reload');
assert(run('targetingReminder()').includes('lowest ID'));
assert(run('targetingReminder()').includes('Starting Player'));
run('gyroWanted=false;saveGyroPreferences();');
console.log('Passed: gyro persists across cards, backgrounding and reload; target and route reminders are visible.');

// Round track, end of the game and guarded round steps.
run(`
const press=a=>{const [action]=[a];if(!screenHTML(s).includes('data-a="'+action+'"'))throw Error('Missing button '+action)};
s=fresh(3);undoStack=[];s.phase=2;s.page='flow';
if(!screenHTML(s).includes('Receive transmission')||screenHTML(s).includes('data-a="next"'))throw Error('Event can be skipped');
`);
app.click('next');
assert.equal(run('s.phase'),2,'Skipping the Event is blocked in the handler too');
run(`draw('event');s.result=null;s.page='flow';press('next');`);
for(const [setup,round,over,pageName] of [['',10,null,'lander'],['s.lander.round=12;',10,null,'home'],['s.round=14;',14,'time','gameover'],['s.autodestruction=10;',10,'destroyed','gameover']]){
 run(`s=fresh(3);undoStack=[];s.round=9;${setup}s.phase=4;s.page='flow';`);
 app.click('next');
 assert.deepEqual([run('s.round'),run('s.over'),run('s.page')],[round,over,pageName]);
 assert(run('valid(s)'));assert(run('screenHTML(s)').length>100);
}
run(`s=fresh(3);undoStack=[];s.round=9;`);
app.click('landermove:-1');assert.deepEqual([run('s.lander.status'),run('s.page')],['arriving','lander'],'Moving the Lander onto the Round marker resolves it');
app.click('lander:landed');assert.equal(run('s.lander.status'),'landed');
app.click('launch');assert.equal(run('s.lander.status'),'landed','Launch only at the start of the Event Phase');
run(`s.phase=2;s.page='flow';press('launch');`);
app.click('launch');assert.equal(run('s.lander.status'),'launched');
for(const [round,token] of [[1,6],[9,14],[10,15],[14,15]]){run(`s=fresh(3);s.round=${round};`);app.click('autodestruct:on');assert.equal(run('s.autodestruction'),token);assert(run('valid(s)'))}
app.click('autodestruct:off');assert.equal(run('s.autodestruction'),null);
run(`s=fresh(3);s.autodestruction=9;`);app.click('endgame:early');
assert(run('screenHTML(s)').includes('Autodestruction is active'));
app.click('keepplaying');assert.deepEqual([run('s.over'),run('s.page')],[null,'home']);
// Saves from before the round track existed still load.
run(`s=fresh(3);s.round=4;delete s.lander;delete s.autodestruction;delete s.over;if(!valid(s))throw Error('Old save rejected');render();if(s.lander.status!=='track'||s.autodestruction!==null)throw Error('Old save not completed');`);
console.log('Passed: Event cannot be skipped; Lander arrival, move and launch; Autodestruction; Round 14 ends the game; older saves load.');

run(`
s=fresh(3);undoStack=[];s.discards.queen=s.decks.queen;s.decks.queen=[];
s.decks.event=['event-real-2',...s.decks.event.filter(x=>x!=='event-real-2')];s.phase=2;s.page='flow';draw('event');
if(screenHTML(s).includes('data-a="eventbag"')||!screenHTML(s).includes('The Queen is dead'))throw Error('Dead Queen offers tokens');
applyEventBag();if(s.bag.some(id=>TOKENS[id].type==='Queen'))throw Error('Dead Queen added tokens');
s=fresh(3);undoStack=[];if(screenHTML(s).includes('component:')||!PROCEDURES.items)throw Error('Items belong in the menu');
if(!PROCEDURES.markerlimits||!markerLimitNote('Place a Malfunction marker').includes('Fire marker'))throw Error('Marker limit missing');
`);
run("s=fresh(3)");app.click('new:1');assert.equal(run('s.players'),3,'2 players minimum');
assert(!html.includes('data-a="new:1"'),'No 1 player button');
console.log('Passed: dead Queen adds no tokens; item effects in the menu; marker limits; 2 players minimum.');

// An unreadable save must survive loading, and stay downloadable once play continues.
const futureSave=JSON.stringify({state:{version:99,round:9},undo:[]});memory=futureSave;
app=boot();run=app.run;
assert.equal(memory,futureSave,'Unreadable save not overwritten on load');
assert.equal(preferences.get('retaliation-unreadable-save'),futureSave);
assert(run('screenHTML(s)').includes('data-a="oldsave"'));
app.click('noise');
assert.notEqual(memory,futureSave);assert.equal(run('unreadableSave()'),futureSave);
app=boot();run=app.run;run(`s.page='settings'`);
assert(run('screenHTML(s)').includes('data-a="oldsave"'));
console.log('Passed: an unreadable save is kept and can be downloaded.');

// First launch asks for the player count; Back returns to the step in progress.
memory=null;app=boot();run=app.run;
assert(run('screenHTML(s)').includes('How many players?'));
app.click('settings');app.click('back');assert(run('screenHTML(s)').includes('How many players?'));
app.click('new:4');assert.deepEqual([run('s.players'),run('s.page'),!!run('s.unstarted')],[4,'setup',false]);
app=boot();run=app.run;assert(!run("s.page='home';screenHTML(s)").includes('How many players?'),'Started game reopens');
run("s.phase=1;s.page='flow'");app.click('history');app.click('back');assert.deepEqual([run('s.page'),run('s.phase')],['flow',1]);
// Shortened cards keep the rules that decide an outcome.
run(`s=fresh(3);s.decks.event=['event-real-3',...s.decks.event.filter(x=>x!=='event-real-3')];s.phase=2;s.page='flow';draw('event');`);
assert(run('screenHTML(s)').includes('Queen counts as 4'));
console.log('Passed: player choice on first launch, Back navigation, shortened cards keep key rules.');

// Terminal look: the round track, countdown and effects switch only display the game.
run("s=fresh(3);s.round=7;s.autodestruction=12;s.page='home';undoStack=[];render()");
assert.equal(run("document.querySelector('#alert').textContent"),'Autodestruction · 5 cycles left');
const track=run('trackCellsHTML(s)');
assert.equal(track.split('<span').length-1,14);assert.equal(track.split('class="past').length-1,6);
assert(track.includes('now"><b></b>7<')&&track.includes('lander"><b>L</b>10<')&&track.includes('boom"><b>A</b>12<'));
run("s.autodestruction=8;render()");assert.equal(run("document.querySelector('#alert').textContent"),'Autodestruction · 1 cycle left');
run("s.autodestruction=null;render()");assert.equal(run("document.querySelector('#alert').hidden"),true);
const gameBefore=run('JSON.stringify(s)');app.click('effects:off');
assert.equal(run('effects'),false);assert.equal(run('JSON.stringify(s)'),gameBefore);assert.equal(run('undoStack.length'),0);
app=boot();run=app.run;assert.equal(run('effects'),false,'Effects setting is remembered');app.click('effects:on');
console.log('Passed: round track cells, Autodestruction countdown, effects switch leaves the game unchanged.');

// No popups: every screen is part of the page.
assert(!/<dialog|showModal/.test(html),'No popups');
run("s=fresh(3);undoStack=[];openAttack()");app.click('history');assert(run('valid(s)'),'Save stays valid away from the attack choice');
app.click('back');assert.equal(run('s.page'),'attack');app.click('home');
assert.deepEqual([run('s.page'),run('!!s.attackSelection'),run('!!s.noiseDialog'),run('s.decks.attack.length')],['home',false,false,20]);
// Suspense names what was really drawn, for every kind of reveal.
run(`s=fresh(3);undoStack=[];rollNoise();`);let scene=JSON.parse(run("JSON.stringify(sceneFor('noise',s))"));
assert.equal(scene.answer,run("s.result.value==='Hazard'?'Proximity alert':'Corridor '+s.result.value"));
for(const kind of ['attack','queen']){run(`s=fresh(3);undoStack=[];draw('${kind}','${kind==='attack'?'Drone':''}')`);scene=JSON.parse(run(`JSON.stringify(sceneFor('${kind}',s))`));assert(scene.answer&&scene.wait<3000,kind);if(kind==='attack')assert.equal(scene.answer,run('s.result.title'))}
const reports={
0:'Room type: A/B/C|Corridors found: 2|Lockdown: close all doors|Proximity alert',
1:'Room type: A/B/C|Corridors found: 3|Noise in 1 corridor|Proximity alert',
2:'Room type: A/B/C|Corridors found: 3|Noise in 2 corridors|Movement behind you: 2 Adults|Listening...',
3:'Room type: A/B/C|Corridors found: 2|Noise in 1 corridor|Systems offline|Lockdown: close all doors|Listening...',
4:'Room type: A/B/C|Corridors found: 3|Noise in 1 corridor|Systems offline|Listening...',
5:'Room type: A/B/C|Corridors found: 2|Noise in 1 corridor|Fire detected|Listening...',
6:'Room type: A/B/C|Corridors found: 2|Noise in 1 corridor|Movement behind you: 3 Adults|Listening...',
7:'Room type: A/B/C|Corridors found: 2|Fire detected|Lockdown: close all doors|Listening...',
8:'Room type: unknown|Corridors found: 3|Noise in 1 corridor|Systems offline|Fire detected|Lockdown: close all doors|Listening...',
9:'Room type: A/B/C|Corridors found: 3|Noise in 1 corridor|Movement behind you: 4 Adults|Listening...',
10:'Room type: unknown|Corridors found: 3|Noise in 1 corridor|Proximity alert',
11:'Room type: unknown|Corridors found: 4|Noise in 4 corridors|Systems offline|Lockdown: close all doors'};
for(const [n,report] of Object.entries(reports)){run(`s=fresh(3);undoStack=[];s.decks.explore=['explore-real-${n}',...s.decks.explore.filter(x=>x!=='explore-real-${n}')];draw('explore')`);scene=JSON.parse(run("JSON.stringify(sceneFor('explore',s))"));assert.equal(scene.readout.map(l=>l.text).join('|'),'Scanning room...|'+report);assert(scene.wait+scene.hold<=7500&&scene.wait===scene.readout.at(-1).end,'Readout time '+(scene.wait+scene.hold))}
const eventReports={
'Overwhelming Enemies':'contacts|Multiple contacts','Hatching':'hatching|An egg opens|Larvae detected','The Queen Awakens':'queen|Queen signature detected','Scent of Prey':'contacts|They have your scent','Panic':'contacts|Heart rate rising',
'Leaving the Shell':'crew|Scanning crew for infection','Breaking In':'contacts|Barricades breached','Egg Protection':'guarded|Drones circling the eggs','Landing Zone Explodes':'blast|Blast at the Landing Zone','Life Support Failure':'failure|Oxygen supply offline',
'Damaging Fire':'fire|Fire spreading|Systems damaged','Generators Overheat':'heat|Generator temperature rising','Protect & Serve':'queen|Drones answering the Queen','Rise of the Machine':'failure|Robot: not responding','System Failure':'failure|Computers offline',
'Reactor Overheating':'overheat|Reactor critical|Check cooling system','Fire Breath':'fire|Oxygen feeding the fire','Damage':'failure|Damage near contacts','Short Circuit':'fire|Short circuit|Ignition','No Way Out':'contacts|Landing Zone surrounded'};
const deadQueenReports={'The Queen Awakens':'flatline|No response','Protect & Serve':'flatline|No Queen signal|Drones still moving'};
assert.deepEqual(JSON.parse(run('JSON.stringify(CATALOG.event.map(c=>c.title).sort())')),Object.keys(eventReports).sort(),'Every event has its own build-up');
for(const alive of [true,false])for(let n=0;n<20;n++){
run(`s=fresh(3);undoStack=[];if(!${alive}){s.discards.queen.push(...s.decks.queen);s.decks.queen=[]}s.decks.event=['event-real-${n}',...s.decks.event.filter(x=>x!=='event-real-${n}')];draw('event')`);
scene=JSON.parse(run("JSON.stringify(sceneFor('event',s))"));const title=run('s.result.title');assert.equal(scene.answer,title);
const [picture,...lines]=(!alive&&deadQueenReports[title]||eventReports[title]).split('|');assert.equal(scene.event.picture,picture);assert.equal(scene.readout.map(l=>l.text).join('|'),['Receiving...',...lines].join('|'));
assert(scene.wait+scene.hold<=4500&&scene.wait>scene.readout.at(-1).end,title+' time '+(scene.wait+scene.hold));
const shownScene=run("sceneHTML(sceneFor('event',s))");assert(!/undefined|NaN/.test(shownScene)&&!shownScene.includes(title.replace('&','&amp;')),'The name comes last')}
const queenTab=()=>run("s.page='home';s.tab='queen';screenHTML(s)");
run('s=fresh(3);undoStack=[]');assert(queenTab().includes('Read vital signs')&&queenTab().includes('data-a="draw:queen"'));
run('s.discards.queen.push(...s.decks.queen);s.decks.queen=[]');assert(queenTab().includes('The Queen is dead')&&!queenTab().includes('data-a="draw:queen"')&&!queenTab().includes('Read vital'),'Dead Queen tab');
for(const [type,alive,reserve,report,growth] of [
['Blank',true,9,'No life signs|2 Adults join the hive|Hive size: N',2],
['Larva',true,9,'Larva maturing|2 Drones join the hive|Hive size: N',1],
['Adult',true,9,'Adult detected|2 Queen signals added|Hive size: N',1],
['Drone',true,9,'Drone detected|2 Queen signals added|Hive size: N',1],
['Adult',false,9,'Adult detected|2 Larvae join the hive|Hive size: N',1],
['Queen',true,9,'Queen signal|Is she on the map?',-1],
['Queen',false,9,'Queen signal lost|2 Drones join the hive|Hive size: N',1],
['Blank',true,1,'No life signs|1 Adult joins the hive|Reserve empty: only 1 added|Hive size: N',1],
['Larva',true,0,'Larva maturing|Reserve empty: none added|Hive size: N',-1]]){
run(`s=fresh(3);undoStack=[];if(!${alive}){s.discards.queen.push(...s.decks.queen);s.decks.queen=[]}{const id=Object.keys(TOKENS).find(id=>TOKENS[id].type==='${type}');for(const k in s.reserve)s.reserve[k]=s.reserve[k].filter(x=>x!==id);s.bag=[id,...s.bag.filter(x=>x!==id)];for(const k of ['Adult','Drone'])if(${reserve}<2)s.reserve[k].length=${reserve}}Math.random=()=>0;globalThis.sizeBefore=s.bag.length;resolveToken('Bag development')`);
scene=JSON.parse(run("JSON.stringify(sceneFor('development',s))"));const size=run('s.bag.length'),before=run('sizeBefore');
assert.equal(scene.readout.map(l=>l.text).join('|'),'Scanning the nest...|'+report.replace(/size: N$/,'size: '+size));assert.equal(size-before,growth,type);assert.equal(scene.nest.eggs,before);assert.equal(scene.nest.eggs+scene.nest.added-(scene.nest.returns?0:1),size);assert(scene.nest.drawn<before&&scene.wait+scene.hold<=6500,'Nest time '+(scene.wait+scene.hold))}
// The radar shows as many contacts as the token places: in the corridor, or dropping into the room.
for(const [id,mode,alive,answer,contacts,where] of [
['blank-0','Noise marker',true,'No contact',0],['larva-0','Noise marker',true,'One larva',1],['adult-0','Noise marker',true,'Two aliens',2],['adult-6','Noise marker',true,'Three aliens',3],['adult-12','Noise marker',true,'Four aliens',4],
['drone-0','Noise marker',true,'Two aliens',2],['drone-2','Noise marker',true,'Three aliens',3],['drone-6','Noise marker',true,'Four aliens',4],['queen-0','Noise marker',true,'The Queen',1,'queen'],['queen-0','Noise marker',false,'One alien',1],
['blank-0','Hazard',true,'No contact',0],['adult-12','Hazard',true,'Adult',1,'drop'],['drone-6','Hazard',true,'Drone',1,'drop'],['larva-0','Hazard',true,'Larva',1,'drop'],['queen-0','Hazard',true,'The Queen',1,'queen'],['queen-0','Hazard',false,'Drone',1,'drop']]){
run(`s=fresh(3);undoStack=[];if(!${alive}){s.discards.queen.push(...s.decks.queen);s.decks.queen=[]}for(const k in s.reserve)s.reserve[k]=s.reserve[k].filter(x=>x!=='${id}');s.bag=['${id}',...s.bag.filter(x=>x!=='${id}')];Math.random=()=>0;resolveToken('${mode}');normalizeQueenInstructions(s)`);
scene=JSON.parse(run("JSON.stringify(sceneFor('token',s))"));const label=[id,mode,alive].join(' '),view=run('screenHTML(s)');
assert.equal(scene.answer,answer,label);assert.equal(scene.radar.contacts.length,contacts,label);assert(new Set(scene.radar.contacts).size<=1,'One sweep reveals them all');assert.equal(scene.tone,contacts?'danger':'calm',label);assert(scene.wait<=4500,label+' '+scene.wait);
for(const [picture,name] of [[scene.radar.picture,'blip'],[view,'blip on']]){assert.equal(picture.split('data-contact').length-1,contacts,label);if(contacts)assert(picture.includes('class="'+name+(where?' '+where:'')+'"'),label)}}
run("s=fresh(3);undoStack=[];Math.random=()=>.35;rollNoise()");let rolled=run("sceneHTML(sceneFor('noise',s))");
assert(rolled.includes('Scanning sector')&&!rolled.includes('Corridor 3'),'The corridor stays hidden until the answer');
assert(run('screenHTML(s)').includes('Signal in corridor 3'));
// Tabs: each action has its own view, and an unfinished result waits in the tab where it was drawn.
run('s=fresh(3);undoStack=[];s.log=[];render()');
const lit=()=>run("document.querySelector('#tabs').innerHTML").match(/data-a="tab:(\w+)"[^>]*aria-current/)[1],waiting=()=>[...run("document.querySelector('#tabs').innerHTML").matchAll(/data-a="tab:(\w+)"[^>]*unfinished/g)].map(m=>m[1]).join();
assert.equal(lit(),'noise');
for(const [tab,action] of [['noise','token:Noise marker'],['noise','manualhazard'],['attack','selectattacker:Adult'],['explore','draw:explore'],['queen','draw:queen'],['round','begin'],['noise','noise']]){app.click('tab:'+tab);assert.equal(lit(),tab);assert(run('screenHTML(s)').includes('data-a="'+action+'"'),tab);assert.equal(run('undoStack.length'),0,'Tabs change nothing')}
for(const [action,kind] of [['token:Noise marker','Noise marker'],['manualhazard','Hazard']]){app.click(action);assert.deepEqual([run('s.result.type'),lit()],[kind,'noise']);run('s=fresh(3);undoStack=[];render()')}
app.click('noise');assert.deepEqual([run('s.page'),lit(),waiting()],['result','noise','']);
app.click('tab:queen');assert.deepEqual([run('s.page'),lit(),waiting()],['home','queen','noise']);
app.click('tab:noise');assert.deepEqual([run('s.page'),waiting()],['result',''],'The roll is still there');
app.click('token:Noise marker');assert.deepEqual([run('s.result.kind'),lit()],['token','noise']);
app.click('done');app.click('tab:attack');app.click('selectattacker:Drone');assert.deepEqual([run('s.page'),run('s.attackSelection.type'),lit()],['attack','Drone','attack']);
app.click('confirmattack');assert.deepEqual([run('s.result.kind'),lit()],['attack','attack']);assert(run('valid(s)'));
app.click('done');assert.deepEqual([run('s.result.kind'),run('s.page'),lit()],['noise','result','noise'],'Back to the interrupted roll');
app.click('done');assert.deepEqual([run('s.page'),run('s.result'),run('!!s.noiseDialog')],['home',null,false]);
app.click('begin');app.click('next');app.click('next');app.click('draw:event');assert.deepEqual([run('s.result.kind'),lit()],['event','round']);
app.click('tab:noise');assert.equal(waiting(),'round');app.click('noise');app.click('done');assert.deepEqual([run('s.result.kind'),run('s.page'),lit()],['event','result','round'],'Noise for an Event returns to it');
app.click('done');app.click('tab:noise');assert.equal(waiting(),'round');app.click('tab:round');assert.equal(run('s.page'),'flow');
app.click('tab:attack');app.click('tab:explore');assert(run('valid(s)'));
app.click('settings');assert.equal(run("document.querySelector('#tabs').innerHTML"),'');app.click('back');assert.equal(lit(),'round');
console.log('Passed: tabs open their view without changing the game; unfinished results wait in their tab; the radar matches every token.');
app.click('settings');app.click('suspense:off');assert.equal(run('suspense'),false);app=boot();run=app.run;assert.equal(run('suspense'),false,'Suspense setting is remembered');app.click('suspense:on');
console.log('Passed: no popups; attack choice survives other screens; suspense names the real result; every exploration card, event and bag development has its own readout; setting remembered.');

// Themed wording never hides the order itself: card effects stay visible, and every rule sits behind one HELP button.
for(const [kind,type] of [['event'],['queen'],['attack','Adult'],['attack','Drone'],['attack','Queen'],['explore']])for(const id of JSON.parse(run('JSON.stringify(CATALOG.'+kind+'.map(c=>c.id))'))){
run(`s=fresh(3);undoStack=[];s.decks.${kind}=['${id}',...s.decks.${kind}.filter(x=>x!=='${id}')];draw('${kind}','${type||''}')`);
const screen=run('screenHTML(s)'),[shown,...help]=screen.split('<details class="help">'),card=JSON.parse(run(`JSON.stringify(CATALOG.${kind}.find(c=>c.id==='${id}'))`));
assert(help.length<=1&&!shown.includes('help-item'),id+' HELP');
if(kind==='event')for(const text of [card.main,card.secondary])assert(shown.includes(run(`escapeHtml(${JSON.stringify(text)})`)),id);
if(kind==='queen'&&card.effect!=='tokens')assert(shown.includes(run(`escapeHtml(${JSON.stringify(card.text)})`)),id);
if(['event','explore'].includes(kind)&&/(Fire|Malfunction) marker/.test(JSON.stringify([card.main,card.secondary])))assert(help[0].includes('Markers run out'),id)}
console.log('Passed: card effects stay visible and the rules sit behind one HELP button.');

// Home readouts show the real game, and flatline when the Queen dies.
run("s=fresh(3);s.log=[{text:'<b>x</b>',time:''}]");
let readouts=run('telemetryHTML(s)');
assert(readouts.includes('12/12')&&readouts.includes('20/20')&&readouts.includes(run('s.bag.length')+' tokens'));
assert(readouts.includes('&lt;b&gt;x')&&!readouts.includes('<b>x</b>'),'Log text is escaped');
run("s.discards.queen=s.decks.queen;s.decks.queen=[]");readouts=run('telemetryHTML(s)');
assert(readouts.includes('Queen dead')&&readouts.includes('class="vitals flat"')&&readouts.includes('d="M0 19h170v1h-170z"'));
console.log('Passed: home readouts follow the game and flatline when the Queen dies.');
