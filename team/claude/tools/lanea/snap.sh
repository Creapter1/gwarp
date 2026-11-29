#!/bin/sh
# sh snap.sh NAME -> copies /home/claude/rel to /home/claude/snap/NAME (tests run on the copy, so edits in rel do not leak in)
rm -rf /home/claude/snap/$1 && mkdir -p /home/claude/snap && cp -r /home/claude/rel /home/claude/snap/$1 && rm -f /home/claude/snap/$1/.git && echo /home/claude/snap/$1/app.html
