"""Import the pinned community dataset while retaining saved-game card identities."""
import html
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
file = root / 'dist/index.html'
page = file.read_text()
source = (root / 'data/nemesis-retaliation-data/README.md').read_text()
revision = 'c7600e0026175343d513c140389839ad2cb7ab9f'
label = 'Nemesis Retaliation Data · ' + revision[:7]

def table(heading):
    section = source.split(heading, 1)[1].split('\n#', 1)[0]
    return [[x.strip() for x in line.strip('|').split('|')] for line in section.splitlines() if line.startswith('|')][2:]

def clean(text):
    return html.unescape(text.replace('<br>', '\n').replace('**', '')).strip()

def current(name):
    return json.loads(re.search(r'const ' + name + r'=(.*?);\n', page)[1])

def replace(name, data):
    global page
    page = re.sub(r'const ' + name + r'=.*?;\n', lambda _: 'const ' + name + '=' + json.dumps(data, ensure_ascii=False) + ';\n', page, count=1)

events = current('EVENT_CARDS')
rows = {r[0].casefold():r for r in table('### 20 Primeblood Event cards')}
for c in events:
    r = rows[c['title'].casefold()]
    c.update(movement=clean(r[1]), main=clean(r[2]), secondary=clean(r[3]))
    c['movement'] = c['movement'].replace('⤢', 'northeast–southwest corridors').replace('⤡', 'northwest–southeast corridors').replace('⟷', 'horizontal corridors')
    c['movementDirections'] = [d for glyph,d in [('⤡','northwest–southeast'),('⟷','horizontal'),('⤢','northeast–southwest')] if glyph in r[1]]
    c['roomMovement'] = 'every Room move' in r[1]
    c['noMovement'] = 'No Intruder' in r[1]
    c['main'] = c['main'].replace('spends Ammo token', 'spends 1 Ammo tactical gear token')
    c['secondary'] = c['secondary'].replace('Resolve a Noise in', 'Resolve a Noise marker in')
    c['text'] = 'MOVEMENT\n'+c['movement']+'\n\nMAIN EFFECT\n'+c['main']+'\n\nSECONDARY EFFECT\n'+c['secondary']
    c.pop('image', None)
    c.update(source=label, manual=False)
replace('EVENT_CARDS', events)

attack_rows = table('### 20 Primeblood Attack cards')
indices = [0,0,0,0,10,0,0,1,2,11,3,4,5,6,9,12,7,8,14,13]
attacks = current('ATTACK_CARDS')
for c, index in zip(attacks, indices):
    row = attack_rows[index]
    assert row[0] == c['title'], (c['id'], row)
    text = clean(row[1]); effects = {}
    for line in text.splitlines():
        if ': ' in line:
            types, effect = line.split(': ',1)
            for kind in types.split(', '): effects[kind] = effect
        else: effects = dict.fromkeys(['Adult','Drone','Queen'], line)
    c.update(effects=effects, text='\n'.join(k+': '+v for k,v in effects.items()), source=label, manual=False)
    c.pop('image', None)
replace('ATTACK_CARDS', attacks)

queens = current('QUEEN_CARDS')
queen_rows = table('### 12 Primeblood Queen Health cards')
for c,index in zip(queens,[1,0,3,3,4,5,7,6,9,8,8,2]):
    row = queen_rows[index]
    assert int(row[0]) == c['extra']
    c.update(text=clean(row[1]), source=label, manual=False)
    c.pop('image', None)
replace('QUEEN_CARDS', queens)

exploration = current('EXPLORATION_CARDS')
explore_rows = table('### 12 Primeblood Exploration cards')
arrows = {'⇖':'NW','⇗':'NE','⇙':'SW','⇘':'SE','⇐':'W','⇒':'E'}
for c,index in zip(exploration,[7,8,9,4,3,5,10,6,1,11,2,0]):
    row = explore_rows[index]
    corridors = [d for glyph,d in arrows.items() if glyph in row[1]]
    noise = [d for glyph,d in arrows.items() if glyph in row[2]]
    assert set(corridors) == set(c['corridors']) and set(noise) == set(c['noiseMarkers'])
    markers = [] if row[3]=='—' else row[3].split(', ')
    assert set(markers) == set(c['roomMarkers'])
    c.update(entrance=clean(row[4]).replace('Make a Noise roll','Make a Noise roll'), source=label, manual=False)
    c.pop('image',None)
replace('EXPLORATION_CARDS', exploration)

# Remove superseded sample catalogs and card scans; current references are text/vector.
page = re.sub(r'const CATALOG=.*?;\n', "const CATALOG={event:[],explore:[],attack:[],queen:[]};\n", page, count=1)
page = re.sub(r'const MANUAL_EXAMPLES=.*?;\n', 'const MANUAL_EXAMPLES=[];\n', page, count=1)
page = page.replace('// Replace this catalog with verified component data. Sample counts are NOT official.', '// Card text from the pinned Nemesis Retaliation Data snapshot. See data attribution.')
start = page.index('// Human-readable icon translations')
end = page.index('for(const c of CATALOG.explore)', start)
page = page[:start] + page[end:]
file.write_text(page)
print('Imported Event 20, Attack 20, Queen Health 12, Exploration 12; stable IDs retained.')
