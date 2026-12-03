# Episode 6 (Claude): "Jimmy the kid" puts his chaos sprite on top of any .sb3 (the game itself stays as it is).
# python3 mkjimmy.py in.sb3 out.sb3 attack[,attack...]
# attacks: clone warp storm text rec sound say stamp list  (each one is a few scripts in the sprite "Jimmy")
import sys, json, zipfile, hashlib, struct, math, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import sbgen
from sbgen import R, SET, CHG, VAR, J, REP, FLAG, WAIT, Sprite, costume
src, dst, attacks = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
zin = zipfile.ZipFile(src); pj = json.loads(zin.read('project.json'))
stage = next(t for t in pj['targets'] if t['isStage']); games = [t['name'] for t in pj['targets'] if not t['isStage']]
j = Sprite(); files = {}
def mut(code, warp): return {"tagName": "mutation", "children": [], "proccode": code, "argumentids": "[]", "warp": "true" if warp else "false"}
def call(code, warp=False): return R('procedures_call', {}, {}, mut(code, warp))
def define(code, body, y, warp=False):
    d = j.nid(); p = j.nid()
    j.B[p] = {"opcode": "procedures_prototype", "next": None, "parent": d, "inputs": {}, "fields": {}, "shadow": True, "topLevel": False, "mutation": dict(mut(code, warp), argumentnames="[]", argumentdefaults="[]")}
    j.B[d] = {"opcode": "procedures_definition", "next": None, "parent": None, "inputs": {"custom_block": [1, p]}, "fields": {}, "shadow": False, "topLevel": True, "x": 900, "y": y}
    j.B[d]['next'] = j.chain(body, d)
FOREVER = lambda body: R('control_forever', {'SUBSTACK': body})
CLONE = lambda who: R('control_create_clone_of', {'CLONE_OPTION': R('control_create_clone_of_menu', {}, {'CLONE_OPTION': who})})
ASCLONE = R('control_start_as_clone')
BC = lambda m: R('event_broadcast', {'BROADCAST_INPUT': R('event_broadcast_menu', {}, {'BROADCAST_OPTION': [m, 'jimmy_' + m]})})
BCW = lambda m: R('event_broadcastandwait', {'BROADCAST_INPUT': R('event_broadcast_menu', {}, {'BROADCAST_OPTION': [m, 'jimmy_' + m]})})
GOT = lambda m: R('event_whenbroadcastreceived', {}, {'BROADCAST_OPTION': [m, 'jimmy_' + m]})
y = 0
def script(blocks):
    global y; j.chain(blocks, None, y); y += 400
bcs = []
if 'clone' in attacks:
    script([FLAG, FOREVER([CLONE('_myself_')] + [CLONE(n) for n in games[:3]])])
    script([ASCLONE, FOREVER([CLONE('_myself_'), R('motion_turnright', {'DEGREES': 7}), R('motion_movesteps', {'STEPS': 3})])])
if 'warp' in attacks:
    define('melt', [FOREVER([CHG('jimmy_n', 1)])], 0, warp=True); script([FLAG, WAIT(3), call('melt', True)])
if 'storm' in attacks:
    bcs += ['storm', 'storm2']
    script([FLAG, WAIT(1), BC('storm')]); script([GOT('storm'), CHG('jimmy_b', 1), BC('storm')])
    script([GOT('storm'), BCW('storm2')]); script([GOT('storm2'), BC('storm')])
if 'text' in attacks:
    script([FLAG, WAIT(1), SET('jimmy_t', 'jimmy'), SET('jimmy_k', 0), REP(40, [SET('jimmy_t', J(VAR('jimmy_t'), VAR('jimmy_t'))), CHG('jimmy_k', 1), WAIT(0)])])
if 'rec' in attacks:
    define('dig', [CHG('jimmy_d', 1), call('dig')], 400); script([FLAG, WAIT(1), call('dig')])
if 'sound' in attacks:
    script([FLAG, REP(30, [CLONE('_myself_')]), FOREVER([R('sound_play', {'SOUND_MENU': R('sound_sounds_menu', {}, {'SOUND_MENU': 'pop'})})])])
    script([ASCLONE, FOREVER([R('sound_play', {'SOUND_MENU': R('sound_sounds_menu', {}, {'SOUND_MENU': 'pop'})})])])
if 'say' in attacks:
    script([FLAG, SET('jimmy_s', 'a' * 1000), REP(12, [SET('jimmy_s', J(VAR('jimmy_s'), VAR('jimmy_s')))]), FOREVER([R('looks_say', {'MESSAGE': VAR('jimmy_s')}), R('looks_think', {'MESSAGE': VAR('jimmy_s')})])])
if 'stamp' in attacks:
    script([FLAG, REP(50, [CLONE('_myself_')])])
    script([ASCLONE, FOREVER([R('motion_goto', {'TO': R('motion_goto_menu', {}, {'TO': '_random_'})}), R('pen_stamp')])])
if 'list' in attacks:
    script([FLAG, FOREVER([R('data_addtolist', {'ITEM': J('jimmy', R('sensing_timer'))}, {'LIST': sbgen.lst('jimmy_L')})])])
# broadcasts are written the way Scratch saves them: [11, name, id] inside the input, no menu block
for k, blk in list(j.B.items()):
    if blk['opcode'] in ('event_broadcast', 'event_broadcastandwait'):
        sid = blk['inputs']['BROADCAST_INPUT'][1]; nm, bid = j.B[sid]['fields']['BROADCAST_OPTION']
        blk['inputs']['BROADCAST_INPUT'] = [1, [11, nm, bid]]; del j.B[sid]
# the sprite, its costume and its sound
svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><rect x="2" y="2" width="36" height="36" rx="8" fill="#ff3b30"/><text x="20" y="27" font-size="20" text-anchor="middle" fill="#fff">J</text></svg>'
c = costume(files, 'jimmy', svg, 20, 20)
rate, n = 22050, 2205; pcm = b''.join(struct.pack('<h', int(9000 * math.sin(i * 2 * math.pi * 660 / rate) * (1 - i / n))) for i in range(n))
wav = b'RIFF' + struct.pack('<I', 36 + len(pcm)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, rate, rate * 2, 2, 16) + b'data' + struct.pack('<I', len(pcm)) + pcm
h = hashlib.md5(wav).hexdigest(); files[h + '.wav'] = wav
snd = {"name": "pop", "assetId": h, "dataFormat": "wav", "format": "", "rate": rate, "sampleCount": n, "md5ext": h + ".wav"}
for v in sbgen.V: stage['variables'].setdefault(v, [v, 0])
for l in sbgen.LISTS: stage['lists'].setdefault(l, [l, []])
for m in bcs: stage['broadcasts']['jimmy_' + m] = m
top = max([t.get('layerOrder', 0) for t in pj['targets']] + [0]) + 1
pj['targets'].append(dict(isStage=False, name='Jimmy', variables={}, lists={}, broadcasts={}, blocks=j.B, comments={}, currentCostume=0, costumes=[c], sounds=[snd],
  volume=100, layerOrder=top, visible=True, x=0, y=0, size=100, direction=90, draggable=False, rotationStyle='all around'))
if 'text' in attacks:   # a kid ticks the box to watch the text grow
    pj.setdefault('monitors', []).append({"id": "jimmy_t", "mode": "default", "opcode": "data_variable", "params": {"VARIABLE": "jimmy_t"}, "spriteName": None, "value": "", "width": 0, "height": 0, "x": 5, "y": 5, "visible": True, "sliderMin": 0, "sliderMax": 100, "isDiscrete": True})
if 'stamp' in attacks and 'pen' not in pj.get('extensions', []): pj.setdefault('extensions', []).append('pen')
zout = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zin.infolist():
    if it.filename != 'project.json': zout.writestr(it, zin.read(it.filename))
for k, d in files.items():
    if k not in zin.namelist(): zout.writestr(k, d)
zout.writestr('project.json', json.dumps(pj)); zout.close()
print('wrote', dst, 'attacks:', ','.join(attacks), 'game sprites:', len(games))
