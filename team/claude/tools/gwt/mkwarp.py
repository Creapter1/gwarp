"""Differential test for the "run without screen refresh" compiler (gw-warp.js), 8 Dec: number words in lists,
compares with empty words, list insert/delete positions, variables that change type inside loops, calls that change
the caller's variables (written back / read again), recursion, reads moved before loops, NaN / Infinity, stop this
script, parameters filled with numbers by compiled calls and with words by a normal script.  node ../ref/diff.js warp.sb3"""
from sbgen import *
import json
files = {}; a = Sprite(); st = Sprite()
def mut(code, ids, warp): return {"tagName": "mutation", "children": [], "proccode": code, "argumentids": json.dumps(ids), "warp": "true" if warp else "false"}
def CALL(code, ids, vals, warp=True): return R('procedures_call', dict(zip(ids, vals)), {}, mut(code, ids, warp))
Y = [0]
def define(code, ids, names, body, warp=True):
    sp = a; d = sp.nid(); p = sp.nid(); B = sp.B; Y[0] += 300
    B[p] = {"opcode": "procedures_prototype", "next": None, "parent": d, "inputs": {}, "fields": {}, "shadow": True, "topLevel": False,
            "mutation": dict(mut(code, ids, warp), argumentnames=json.dumps(names), argumentdefaults=json.dumps(["" for n in names]))}
    for i_, nm in zip(ids, names):
        k = sp.nid(); B[k] = {"opcode": "argument_reporter_string_number", "next": None, "parent": p, "inputs": {}, "fields": {"VALUE": [nm, None]}, "shadow": True, "topLevel": False}; B[p]['inputs'][i_] = [1, k]
    B[d] = {"opcode": "procedures_definition", "next": None, "parent": None, "inputs": {"custom_block": [1, p]}, "fields": {}, "shadow": False, "topLevel": True, "x": 700, "y": Y[0]}
    B[d]['next'] = sp.chain(body, d)
ARG = lambda nm: R('argument_reporter_string_number', {}, {'VALUE': nm})
ADD = lambda n, x: R('data_addtolist', {'ITEM': x}, {'LIST': lst(n)})
INS = lambda n, i, x: R('data_insertatlist', {'INDEX': i, 'ITEM': x}, {'LIST': lst(n)})
DEL = lambda n, i: R('data_deleteoflist', {'INDEX': i}, {'LIST': lst(n)})
DELALL = lambda n: R('data_deletealloflist', {}, {'LIST': lst(n)})
REPL = lambda n, i, x: R('data_replaceitemoflist', {'INDEX': i, 'ITEM': x}, {'LIST': lst(n)})
ITEM = lambda n, i: R('data_itemoflist', {'INDEX': i}, {'LIST': lst(n)})
LEN = lambda n: R('data_lengthoflist', {}, {'LIST': lst(n)})
IF = lambda c, body: R('control_if', {'CONDITION': c, 'SUBSTACK': body})
IFE = lambda c, b1, b2: R('control_if_else', {'CONDITION': c, 'SUBSTACK': b1, 'SUBSTACK2': b2})
UNTIL = lambda c, body: R('control_repeat_until', {'CONDITION': c, 'SUBSTACK': body})
STOP = R('control_stop', {}, {'STOP_OPTION': 'this script'}, {"tagName": "mutation", "children": [], "hasnext": "false"})
BR = lambda e: J('[', J(e, ']'))          # text with brackets: compared exactly (".8" is not "0.8")
def listtext(n, out):                      # out = every item of list n in brackets
    return [SET(out, ''), SET('lt_i', 1), REP(LEN(n), [SET(out, J(VAR(out), BR(ITEM(n, VAR('lt_i'))))), CHG('lt_i', 1)])]

# 1 number words in a list: read as numbers in maths, kept as words in text
define('sumL', [], [], [SET('ws_sum', 0), SET('ws_i', 1),
    REP(LEN('NW'), [CHG('ws_sum', ITEM('NW', VAR('ws_i'))), CHG('ws_i', 1)]),
    *listtext('NW', 'ws_txt'),
    SET('ws_mul', M('multiply', ITEM('NW', 1), 10)), SET('ws_cmp1', C('gt', ITEM('NW', 1), '0.5')),
    SET('ws_cmp2', C('equals', ITEM('NW', 1), '0.8')), SET('ws_cmp3', C('lt', ITEM('NW', 2), ITEM('NW', 1))),
    SET('ws_inf', A(ITEM('NW2', 1), 1)), SET('ws_inft', BR(ITEM('NW2', 1)))])
define('sumL2', [], [], [SET('ws_sum2', 0), SET('ws_j', 1), REP(LEN('NW'), [CHG('ws_sum2', ITEM('NW', VAR('ws_j'))), CHG('ws_j', 1)]), SET('ws_c3', M('multiply', ITEM('NW', 3), 2))])
# 2 compares with empty words (literal and in a variable)
define('cmpE', [], [], [SET('ev', ''), SET('ev0', 0),
    SET('ce1', C('lt', '', 0)), SET('ce2', C('gt', '', 0)), SET('ce3', C('equals', '', 0)), SET('ce4', C('equals', 0, '')),
    SET('ce5', C('equals', '', '')), SET('ce6', C('equals', ' ', 0)), SET('ce7', C('lt', VAR('ev'), -5)), SET('ce8', C('gt', VAR('ev'), '')),
    SET('ce9', C('lt', VAR('ev'), 'a')), SET('ce10', C('gt', VAR('ev'), 'a')), SET('ce11', C('gt', VAR('ev0'), VAR('ev'))),
    SET('ce12', C('lt', VAR('ev0'), VAR('ev'))), SET('ce13', C('equals', VAR('ev'), VAR('ev0')))])
# 3 list insert / delete at many positions (typed, literal and word positions)
define('listops', [], [], [DELALL('Q'), *[ADD('Q', x) for x in 'abcde'],
    INS('Q', 1, 'x1'), INS('Q', 3, 'x3'), INS('Q', A(LEN('Q'), 1), 'xe'), INS('Q', 0, 'bad0'), INS('Q', 20, 'bad20'), INS('Q', '2.7', 'x27'),
    DEL('Q', 1), DEL('Q', 3), DEL('Q', 'last'), DEL('Q', 0), DEL('Q', 50),
    SET('qi', 2), REP(3, [INS('Q', VAR('qi'), J('v', VAR('qi'))), CHG('qi', 1)]),
    SET('qj', 4), REP(2, [DEL('Q', VAR('qj')), CHG('qj', -1)]),
    ADD('Q', '3'), DEL('Q', ITEM('Q', LEN('Q'))), INS('Q', 'last', 'L1'), REPL('Q', 'last', 'L2'), REPL('Q', '1.9', 'r1'),
    *listtext('Q', 'lq'), SET('lqn', LEN('Q'))])
# 4 a variable that changes type inside a loop
define('mixtypes', [], [], [SET('mt', ''), SET('mk', 0), SET('mtx', ''),
    REP(6, [CHG('mk', 1), IFE(C('equals', VAR('mk'), 3), [SET('mt', 'abc')], [SET('mt', M('multiply', VAR('mk'), 2))]), SET('mtx', J(VAR('mtx'), BR(VAR('mt'))))]),
    SET('mts', A(VAR('mt'), 1)), SET('mw', 'x'), REP(4, [IFE(C('equals', VAR('mw'), 'x'), [SET('mw', 1)], [CHG('mw', VAR('mw'))])]), SET('mw2', VAR('mw'))])
# 5 calls that change (or only read) the caller's variables
define('cf_inner %s', ['ci'], ['n'], [CHG('cx', 10), SET('cy', A(VAR('cy'), ARG('n')))])
define('cf_cond %s', ['cc'], ['n'], [IF(C('gt', ARG('n'), 0), [SET('cx', 999)])])
define('cf_readz', [], [], [SET('cr4', M('multiply', VAR('cz'), 2))])
define('cf_outer', [], [], [SET('cx', 1), SET('cy', 100), CALL('cf_inner %s', ['ci'], [5]), SET('cr1', J(VAR('cx'), J(',', VAR('cy')))),
    SET('cx', 50), CALL('cf_cond %s', ['cc'], [0]), SET('cr2', VAR('cx')), CALL('cf_cond %s', ['cc'], [1]), SET('cr3', VAR('cx')),
    SET('cz', 7), CALL('cf_readz', [], []), SET('cz', A(VAR('cz'), 1)), SET('cr5', VAR('cz')),
    SET('cw', 0), REP(5, [CHG('cw', 1), CALL('cf_inner %s', ['ci'], [VAR('cw')])]), SET('cr6', J(VAR('cx'), J(',', J(VAR('cy'), J(',', VAR('cw'))))))])
# 6 recursion
define('rc %s', ['rn'], ['n'], [IF(C('gt', ARG('n'), 0), [CHG('rdepth', 1), SET('rlog', J(VAR('rlog'), ARG('n'))), CALL('rc %s', ['rn'], [M('subtract', ARG('n'), 1)]), CHG('rsum', ARG('n'))])])
# 7 reads that look fixed but a call inside the loop changes the list / the position
define('hz_mod', [], [], [REPL('H', 2, A(ITEM('H', 2), 10))])
define('hz_k', [], [], [CHG('hz_k', 1)])
define('hz', [], [], [DELALL('H'), ADD('H', 1), ADD('H', 2), ADD('H', 3), ADD('H', 4), ADD('H', 5), ADD('H', 6), SET('hz_s', 0), SET('hz_k', 1),
    REP(4, [CHG('hz_s', ITEM('H', 2)), CALL('hz_mod', [], []), CHG('hz_s', ITEM('H', VAR('hz_k'))), CALL('hz_k', [], [])]),
    SET('hz_t', 0), SET('hz_p', 3), REP(5, [CHG('hz_t', M('multiply', ITEM('H', 1), ITEM('H', VAR('hz_p'))))]),
    SET('hz_u', 0), REP(3, [CHG('hz_u', ITEM('H', 1)), REPL('H', 1, A(ITEM('H', 1), 1))])])
# 8 NaN and Infinity
define('nanops', [], [], [SET('nn', 0), CHG('nn', M('divide', 1, 0)), SET('nn1', VAR('nn')), CHG('nn', M('subtract', 0, M('divide', 1, 0))),
    SET('nn2', BR(VAR('nn'))), SET('nn3', A(VAR('nn'), 5)), SET('nn4', C('gt', VAR('nn'), 0)), SET('nn5', C('lt', VAR('nn'), 'a')),
    SET('nn6', BR(M('multiply', M('divide', 1, 0), 0))), SET('nn7', C('equals', VAR('nn'), 'nan')), SET('nn8', BR(F('sqrt', -1))),
    SET('nn9', A(F('sqrt', -1), 2))])
# 9 a loop whose condition and step use a word that is a number
define('whileloop', [], [], [SET('wl', 0), SET('wv', '1'), UNTIL(C('gt', VAR('wl'), 20), [CHG('wl', VAR('wv')), SET('wv', J(VAR('wv'), ''))]), SET('wl2', VAR('wl'))])
# 10 stop this script inside a called block
define('st_b', [], [], [SET('sa', 2), SET('sb', 1), STOP, SET('sb', 99)])
define('st_a', [], [], [SET('sa', 1), CALL('st_b', [], []), SET('sa', A(VAR('sa'), 1))])
# 11 a variable holding ".8" (a slider / typed value): maths and text
define('dtest', [], [], [SET('dacc', 0), REP(3, [CHG('dacc', M('multiply', VAR('dv'), 2))]), SET('dtxt', BR(VAR('dv'))), SET('dcmp', C('equals', VAR('dv'), '0.8'))])
# 12 parameters filled with numbers by compiled calls, and with words by a normal script
define('pt %s %s', ['pa', 'pb'], ['a', 'b'], [SET('pt_r', J(VAR('pt_r'), BR(J(ITEM('Q', ARG('a')), M('multiply', ARG('b'), 3)))))])
define('ptcaller', [], [], [CALL('pt %s %s', ['pa', 'pb'], [1, 2]), CALL('pt %s %s', ['pa', 'pb'], [A(1, 1), M('divide', 1, 4)])])

main = [FLAG, DELALL('NW'), *[ADD('NW', x) for x in ['.8', '0.0', '5', '1e3', ' ', '', 'abc', '-0', '-2.50']], DELALL('NW2'), ADD('NW2', 'Infinity'),
    CALL('sumL', [], []), REPL('NW', 3, '50'), ADD('NW', '.25'), CALL('sumL2', [], []), CALL('cmpE', [], []), CALL('listops', [], []), CALL('mixtypes', [], []), CALL('cf_outer', [], []),
    SET('rlog', ''), SET('rsum', 0), SET('rdepth', 0), CALL('rc %s', ['rn'], [5]), CALL('hz', [], []), CALL('nanops', [], []),
    CALL('whileloop', [], []), CALL('st_a', [], []), SET('dv', '.8'), CALL('dtest', [], []),
    SET('pt_r', ''), CALL('pt %s %s', ['pa', 'pb'], ['2', 'x']), CALL('pt %s %s', ['pa', 'pb'], ['last', ' 4 ']), CALL('ptcaller', [], []),
    SET('ready', 1)]
T0 = target('Stage', st.B, [costume(files, 'b1', BG('#ffffff'), 240, 180)], stage=True)
var('ready')
import sys
if len(sys.argv) > 1:   # warp2.sb3: every test runs inside one compiled block (the compiled blocks call each other)
    body = main[1:-1]; main[:] = [FLAG, CALL('runall', [], []), SET('ready', 1)]; define('runall', [], [], [REP(1, body)])
a.chain(main, None, 0)
cs = [costume(files, 'a', CIRC, 30, 30)]
TA = target('A', a.B, cs, order=1)
save(sys.argv[1] if len(sys.argv) > 1 else 'warp.sb3', [T0, TA], files); print(len(V), 'vars', len(a.B), 'blocks')
