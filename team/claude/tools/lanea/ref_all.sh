#!/bin/sh
# sh ref_all.sh APP [list]  -> one line per referee project (the lane C list + the old ones)
APP=${1:-/home/claude/rel/app.html}; G=/home/claude/gwt; cd /home/claude/ref
L=${2:-"par:6000 par2:6000 probe:6000 mini:6000 nat:6000 join:6000 stop:6000 ep:6000 par3:14000 par4:6000 quirk:6000 order:6000 motion:6000 ctrl:6000 proc:6000 vol:6000 time:6000 text:6000 touch:6000 math:6000 of:6000 fence:6000 sndv:6000 bd:6000 clvar:6000 cmp:6000 idx:6000 fmt:6000 bool:6000 cost:6000 bcast:6000 chg:6000 rand:8000 list2:8000 yield:5000 waitu:6000 deep:15000 lay1:5000 lay2:5000 lay3:5000 lay4:5000 lay5:5000 lay6:5000 lay7:5000 lay8:5000 lay9:5000 lay10:5000 lay11:5000 lay12:5000 lay13:5000 lay14:5000 lay15:5000"}
for p in $L; do n=${p%:*}; printf "%-7s " $n; node diff.js $G/$n.sb3 ${p#*:} $APP 2>&1 | grep -v '^$' | head -4 | tr '\n' '|' | cut -c1-300; echo; done
echo REF-DONE
