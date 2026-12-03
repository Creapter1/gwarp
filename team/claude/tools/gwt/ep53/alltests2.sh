# full test list for the build in /home/claude/rel (1 Dec)
cd /tmp/ep4 && sh final.sh
cd /home/claude/ref
for f in callpar listpar; do echo "== $f"; timeout 200 node diff.js /home/claude/at/team/claude/tools/gwt/$f.sb3 8000 2>&1 | tail -4 | cut -c1-240; done
for f in shadow leaf; do echo "== $f"; timeout 200 node diff.js /tmp/shadow/$f.sb3 5000 2>&1 | tail -4 | cut -c1-240; done
echo "== ep5"; cd /tmp/ep5 && timeout 400 node ep5.js /home/claude/rel/app.html /tmp/ep5/run_all_ep5 2>&1 | tail -6 | cut -c1-300
echo "== ep5 rec"; timeout 400 node /home/claude/at/team/claude/tools/gwt/ep5/rec.js /home/claude/rel/app.html /tmp/ep5/run_all_rec 2>&1 | tail -4 | cut -c1-300
echo "== ep5 keys"; timeout 300 node /home/claude/at/team/claude/tools/gwt/ep5/keys.js /home/claude/rel/app.html /tmp/ep5/run_all_keys 2>&1 | tail -4 | cut -c1-300
echo "== ep53 leafpar"; cd /home/claude/ref && timeout 300 node diff.js /home/claude/at/team/claude/tools/gwt/leafpar.sb3 6000 2>&1 | tail -2 | cut -c1-200
echo "== ep53 spacepar"; timeout 300 node diff.js /home/claude/at/team/claude/tools/gwt/spacepar.sb3 4000 2>&1 | tail -2 | cut -c1-200
echo "== ep53 bigundo"; cd /home/claude/at/team/claude/tools/gwt && timeout 300 node ep53/bigundo.js biglist.sb3 2>&1 | tail -1
echo "== ep53 menupar"; cd /home/claude/ref && timeout 300 node diff.js /home/claude/at/team/claude/tools/gwt/menupar.sb3 5000 2>&1 | tail -2 | cut -c1-200
echo "== ep6 recpar"; cd /home/claude/ref && timeout 300 node diff.js /home/claude/at/team/claude/tools/gwt/recpar.sb3 5000 2>&1 | tail -2 | cut -c1-200
echo "== ep6 save-open"; cd /home/claude/at/team/claude/tools/gwt && timeout 1500 node ep6/t_saveopen.js snd.sb3 pen.sb3 menupar.sb3 big.sb3 2>&1 | tail -5 | cut -c1-200
echo ALL-TESTS-DONE
