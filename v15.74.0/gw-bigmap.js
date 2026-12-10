/* gw-bigmap.js - Big map (parallax): a tool that builds a big, scrolling, wrap-around map out of picture layers.
   Claude, 23 Nov 2026 (owner: "the map is 2D so it will calculate a location ... to make it look like the parallax that moves";
   "don't create the game, create the tools so someone else can use them to create the game").

   You pick a picture for every layer (your own vector costumes / backdrops, or the example pictures), set how fast each
   layer follows the camera, and drag the live preview to see the parallax and the wrap-around. "Add to project" then adds
   one sprite per layer with the code already written in plain Scratch blocks (no extension, Scratch-compatible):
   global variables "cam x" / "cam y" (your own code moves the camera) and "world width". A picture wider than the stage
   is cut into stage-wide pieces (exact vector cuts), so a really big map works too. Nothing else in the project is touched.
   For everyone now, marked "Preview" (owner, 9 Dec: "make them visible for everyone with a small Preview label").
   Kill switch: localStorage['gwarp-off-bigmap'] = '1'.
   1.1.0 (same day): the Stage sends "map: draw" every frame and everything on the map draws then, so the map and the
   sprites always use the same camera. "Sprites on the map": the player (the camera follows it, try-out arrow keys) and
   world objects (enemies, coins...) get world x / world y and plain Scratch code on the user's own sprites.
   2.0.0 (Claude, 9 Dec 2026, owner: "make it so people can actually use the map and recreate those things, or have a little tiny
   tutorial"): a MAP MAKER. Pick a piece (tree, house, coin... or any of your own vector costumes) and click the map to place it,
   again and again; drag a piece to move it, Delete removes it, Ctrl+D copies it, a size slider; pieces go on the layer you pick and
   become part of that layer's picture (so they scroll with it, at its speed). A layer can repeat its picture ("Length") so a long
   ground with your own things is easy. Drag your player / world sprites on the map to set where they start; no player yet = the
   example jet (it points where it flies). Undo / Redo for every change; the map is remembered on this computer, and adding it
   again replaces the old map sprites (after asking). A 7-step "Try this" tutorial runs inside the window the first time.
   Safe: 8 layers, 300 pieces a layer, 400 map pieces and 25 MB at most; keys never reach the app while the window is open.
   API: window.GW_BIGMAP { open, pieces, layerScripts, worldScripts, stageScripts, add }. */
(function () {
  'use strict';
  try { if (localStorage.getItem('gwarp-off-bigmap') === '1') return; } catch (e) {}
  if (window.GW_BIGMAP) return;
  var EXAMPLES = {"Mountains": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"480\" height=\"200\" viewBox=\"0 0 480 200\"><g id=\"far\"><path d=\"M0 120 L40 59 L82 46 L114 108 L147 86 L195 47 L254 104 L290 44 L322 95 L365 48 L402 51 L449 94 L480 120 L480 200 L0 200 Z\" fill=\"#93c5fd\"/></g><g id=\"near\"><path d=\"M0 148 L40 100 L82 83 L114 141 L147 115 L195 89 L254 142 L290 78 L322 125 L365 91 L402 90 L449 129 L480 151 L480 200 L0 200 Z\" fill=\"#60a5fa\" opacity=\".8\"/></g></svg>", "Clouds": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"480\" height=\"140\" viewBox=\"0 0 480 140\" opacity=\".92\"><g transform=\"translate(70 60) scale(1.0)\"><ellipse cx=\"0\" cy=\"10\" rx=\"44\" ry=\"16\" fill=\"#ffffff\"/><circle cx=\"-16\" cy=\"0\" r=\"18\" fill=\"#ffffff\"/><circle cx=\"10\" cy=\"-6\" r=\"22\" fill=\"#ffffff\"/><ellipse cx=\"0\" cy=\"18\" rx=\"40\" ry=\"6\" fill=\"#dbeafe\"/></g><g transform=\"translate(210 95) scale(0.7)\"><ellipse cx=\"0\" cy=\"10\" rx=\"44\" ry=\"16\" fill=\"#ffffff\"/><circle cx=\"-16\" cy=\"0\" r=\"18\" fill=\"#ffffff\"/><circle cx=\"10\" cy=\"-6\" r=\"22\" fill=\"#ffffff\"/><ellipse cx=\"0\" cy=\"18\" rx=\"40\" ry=\"6\" fill=\"#dbeafe\"/></g><g transform=\"translate(330 45) scale(1.2)\"><ellipse cx=\"0\" cy=\"10\" rx=\"44\" ry=\"16\" fill=\"#ffffff\"/><circle cx=\"-16\" cy=\"0\" r=\"18\" fill=\"#ffffff\"/><circle cx=\"10\" cy=\"-6\" r=\"22\" fill=\"#ffffff\"/><ellipse cx=\"0\" cy=\"18\" rx=\"40\" ry=\"6\" fill=\"#dbeafe\"/></g><g transform=\"translate(430 100) scale(0.6)\"><ellipse cx=\"0\" cy=\"10\" rx=\"44\" ry=\"16\" fill=\"#ffffff\"/><circle cx=\"-16\" cy=\"0\" r=\"18\" fill=\"#ffffff\"/><circle cx=\"10\" cy=\"-6\" r=\"22\" fill=\"#ffffff\"/><ellipse cx=\"0\" cy=\"18\" rx=\"40\" ry=\"6\" fill=\"#dbeafe\"/></g></svg>", "City": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"480\" height=\"220\" viewBox=\"0 0 480 220\"><rect x=\"6\" y=\"89\" width=\"27\" height=\"131\" fill=\"#475569\"/><rect x=\"11\" y=\"109\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"11\" y=\"121\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"20\" y=\"121\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"20\" y=\"133\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"11\" y=\"145\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"20\" y=\"145\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"20\" y=\"169\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"45\" y=\"72\" width=\"46\" height=\"148\" fill=\"#1e293b\"/><rect x=\"50\" y=\"80\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"50\" y=\"92\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"59\" y=\"92\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"77\" y=\"92\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"59\" y=\"104\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"68\" y=\"104\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"77\" y=\"104\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"59\" y=\"116\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"68\" y=\"116\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"77\" y=\"116\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"50\" y=\"128\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"59\" y=\"128\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"77\" y=\"128\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"50\" y=\"140\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"59\" y=\"140\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"68\" y=\"140\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"50\" y=\"152\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"68\" y=\"152\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"68\" y=\"164\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"77\" y=\"164\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"101\" y=\"4\" width=\"44\" height=\"216\" fill=\"#334155\"/><rect x=\"124\" y=\"12\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"106\" y=\"24\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"115\" y=\"36\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"36\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"106\" y=\"48\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"115\" y=\"48\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"48\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"133\" y=\"48\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"106\" y=\"60\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"60\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"133\" y=\"60\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"106\" y=\"72\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"72\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"133\" y=\"72\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"106\" y=\"84\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"106\" y=\"96\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"115\" y=\"96\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"96\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"115\" y=\"108\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"108\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"133\" y=\"108\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"106\" y=\"120\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"115\" y=\"120\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"133\" y=\"120\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"106\" y=\"132\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"115\" y=\"132\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"132\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"144\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"115\" y=\"156\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"124\" y=\"168\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"133\" y=\"168\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"149\" y=\"18\" width=\"41\" height=\"202\" fill=\"#334155\"/><rect x=\"154\" y=\"26\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"26\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"181\" y=\"26\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"163\" y=\"38\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"181\" y=\"38\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"50\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"181\" y=\"50\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"154\" y=\"62\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"154\" y=\"74\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"163\" y=\"74\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"74\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"154\" y=\"86\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"163\" y=\"86\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"86\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"163\" y=\"98\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"181\" y=\"98\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"154\" y=\"110\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"110\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"122\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"154\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"154\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"163\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"181\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"154\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"163\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"172\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"196\" y=\"-6\" width=\"42\" height=\"226\" fill=\"#1e293b\"/><rect x=\"228\" y=\"2\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"14\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"219\" y=\"14\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"210\" y=\"26\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"228\" y=\"26\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"38\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"210\" y=\"38\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"219\" y=\"38\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"228\" y=\"38\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"219\" y=\"50\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"62\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"228\" y=\"62\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"74\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"219\" y=\"74\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"86\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"219\" y=\"86\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"210\" y=\"98\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"228\" y=\"98\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"110\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"219\" y=\"110\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"122\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"219\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"228\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"201\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"228\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"210\" y=\"158\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"228\" y=\"158\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"210\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"219\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"228\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"250\" y=\"54\" width=\"36\" height=\"166\" fill=\"#3f4a5e\"/><rect x=\"264\" y=\"62\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"255\" y=\"86\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"255\" y=\"98\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"264\" y=\"98\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"273\" y=\"98\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"264\" y=\"122\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"273\" y=\"122\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"264\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"273\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"264\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"273\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"273\" y=\"158\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"255\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"264\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"273\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"296\" y=\"113\" width=\"43\" height=\"107\" fill=\"#334155\"/><rect x=\"301\" y=\"121\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"319\" y=\"121\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"328\" y=\"121\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"310\" y=\"133\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"319\" y=\"133\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"328\" y=\"133\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"301\" y=\"157\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"301\" y=\"169\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"310\" y=\"169\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"319\" y=\"169\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"328\" y=\"169\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"345\" y=\"102\" width=\"39\" height=\"118\" fill=\"#475569\"/><rect x=\"377\" y=\"110\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"368\" y=\"122\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"359\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"377\" y=\"134\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"350\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"377\" y=\"146\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"350\" y=\"158\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"359\" y=\"158\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"368\" y=\"158\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"377\" y=\"158\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"350\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"368\" y=\"170\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"394\" y=\"22\" width=\"26\" height=\"198\" fill=\"#1e293b\"/><rect x=\"399\" y=\"30\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"408\" y=\"30\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"408\" y=\"42\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"408\" y=\"54\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"408\" y=\"66\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"399\" y=\"78\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"399\" y=\"90\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"399\" y=\"126\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"408\" y=\"126\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"399\" y=\"138\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"408\" y=\"138\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"399\" y=\"150\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"408\" y=\"150\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"408\" y=\"162\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"424\" y=\"116\" width=\"34\" height=\"104\" fill=\"#334155\"/><rect x=\"438\" y=\"124\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"429\" y=\"136\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"447\" y=\"136\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"429\" y=\"148\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"429\" y=\"160\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"438\" y=\"160\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"447\" y=\"160\" width=\"4\" height=\"5\" fill=\"#fde68a\" opacity=\".85\"/><rect x=\"0\" y=\"196\" width=\"480\" height=\"24\" fill=\"#1e293b\"/></svg>", "Ground": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"480\" height=\"120\" viewBox=\"0 0 480 120\"><rect x=\"0\" y=\"0\" width=\"480\" height=\"120\" fill=\"#4d7c0f\"/><rect x=\"0\" y=\"0\" width=\"480\" height=\"10\" fill=\"#84cc16\"/><rect x=\"0\" y=\"22\" width=\"480\" height=\"26\" fill=\"#3f3f46\"/><rect x=\"14\" y=\"33\" width=\"44\" height=\"4\" fill=\"#fafafa\"/><rect x=\"94\" y=\"33\" width=\"44\" height=\"4\" fill=\"#fafafa\"/><rect x=\"174\" y=\"33\" width=\"44\" height=\"4\" fill=\"#fafafa\"/><rect x=\"254\" y=\"33\" width=\"44\" height=\"4\" fill=\"#fafafa\"/><rect x=\"334\" y=\"33\" width=\"44\" height=\"4\" fill=\"#fafafa\"/><rect x=\"414\" y=\"33\" width=\"44\" height=\"4\" fill=\"#fafafa\"/><circle cx=\"20\" cy=\"78\" r=\"6\" fill=\"#365314\"/><circle cx=\"60\" cy=\"90\" r=\"9\" fill=\"#365314\"/><circle cx=\"100\" cy=\"102\" r=\"6\" fill=\"#365314\"/><circle cx=\"140\" cy=\"78\" r=\"9\" fill=\"#365314\"/><circle cx=\"180\" cy=\"90\" r=\"6\" fill=\"#365314\"/><circle cx=\"220\" cy=\"102\" r=\"9\" fill=\"#365314\"/><circle cx=\"260\" cy=\"78\" r=\"6\" fill=\"#365314\"/><circle cx=\"300\" cy=\"90\" r=\"9\" fill=\"#365314\"/><circle cx=\"340\" cy=\"102\" r=\"6\" fill=\"#365314\"/><circle cx=\"380\" cy=\"78\" r=\"9\" fill=\"#365314\"/><circle cx=\"420\" cy=\"90\" r=\"6\" fill=\"#365314\"/><circle cx=\"460\" cy=\"102\" r=\"9\" fill=\"#365314\"/></svg>"};
  var TILE = 480, OVER = 2;          /* every piece is 480 wide (+2 px overlap so no hairline seam shows, even when smoothed) */
  function by(id) { return document.getElementById(id); }
  function toast(t) { try { if (window.GW_TOAST) return window.GW_TOAST(t); } catch (e) {} var d = document.createElement('div'); d.className = 'gwbm-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3000); }
  function fx(n) { return (Math.round(n * 1000) / 1000).toString(); }
  function mod(a, b) { return ((a % b) + b) % b; }     /* like Scratch's mod: never negative */

  /* ---------- pictures -> pieces ----------
     side  : a layer that repeats left/right (sky, hills, city): the picture is scaled evenly to a whole number of 480-wide pieces.
     giant : a giant map that scrolls in X and Y: cut into a grid of 480 x 360 pieces at its own size (no scaling).
     Every piece only keeps the shapes that touch it (big maps stay small), is clipped to its own window, and gets a
     transparent 24 px margin: Scratch pushes a sprite that is (almost) off the stage back in ("fencing"), and the margin
     keeps every piece's box over the stage so that never happens. The window is 2 px wider so no hairline seam shows. */
  var PAD = 24, CELL_H = 360;
  /* 9 Dec (owner: "a giant map must not eat all memory and crash the tab"): size caps. A picture of 8 MB at most, a side layer
     4096 px tall at most (its pieces included), the pieces of one layer 25 MB at most (checked WHILE they are made, so a big
     picture inside a big map stops early instead of filling the memory), 400 pieces a layer and 800 in the whole map. */
  var CAP = { src: 8e6, sideH: 4096, out: 25e6, layer: 400, all: 800, thingY: 1400 };
  function measure(root) {
    var host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-10000px;top:-10000px;width:10px;height:10px;overflow:hidden;visibility:hidden;pointer-events:none';
    var live = document.importNode(root, true); host.appendChild(live); document.body.appendChild(host);
    try {
      var inv = live.getScreenCTM(); inv = inv && inv.inverse(); var boxes = [];
      for (var i = 0; i < live.childNodes.length; i++) {
        var c = live.childNodes[i], b = null;
        if (c.nodeType === 1 && inv && c.getBBox) { try { var bb = c.getBBox(), m = inv.multiply(c.getScreenCTM()), sw = 0; try { sw = parseFloat(getComputedStyle(c).strokeWidth) || 0; } catch (e) {}
          [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].forEach(function (p) { var x = m.a * p[0] + m.c * p[1] + m.e, y = m.b * p[0] + m.d * p[1] + m.f; if (!b) b = [x, y, x, y]; else { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } });
          if (b) { b[0] -= sw; b[1] -= sw; b[2] += sw; b[3] += sw; } } catch (e) { b = null; } }
        boxes.push(b);      /* null = keep it everywhere (defs, styles, things that can't be measured) */
      }
      return boxes;
    } finally { host.remove(); }
  }
  /* 2.0.0: opts = { reps: how many times a side layer repeats its picture (1-20), things: [{ k, x, y, s }] placed pieces in layer
     pixels (x from the left, y from the picture's top, s = size %), stamps: { key: stamp } }. A side layer grows up / down for
     pieces that stick out of its picture (yShift = how far its middle moved, in pixels, down = +). */
  function pieces(svgText, kind, opts) {
    opts = opts || {};
    if (String(svgText || '').length > CAP.src) throw new Error('This picture is too big for Big map (' + (Math.round(String(svgText).length / 1e5) / 10) + ' MB, 8 MB at most).');
    var doc = new DOMParser().parseFromString(String(svgText || ''), 'image/svg+xml'), root = doc.documentElement;
    if (!root || root.localName !== 'svg' || doc.getElementsByTagName('parsererror').length) throw new Error('This picture is not a vector (SVG) picture.');
    var vb = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), w = parseFloat(root.getAttribute('width')), h = parseFloat(root.getAttribute('height'));
    if (vb.length !== 4 || vb.some(isNaN) || vb[2] <= 0 || vb[3] <= 0) { if (!(w > 0 && h > 0)) throw new Error('This picture has no size.'); vb = [0, 0, w, h]; }
    if (!(w > 0)) w = vb[2]; if (!(h > 0)) h = vb[3];
    var giant = kind === 'giant', cols, rows, k, cellH, reps = giant ? 1 : Math.max(1, Math.min(20, Math.round(+opts.reps || 1)));
    if (giant) { k = w / vb[2]; cols = Math.max(1, Math.ceil(w / TILE - 0.001)); rows = Math.max(1, Math.ceil(h / CELL_H - 0.001)); cellH = CELL_H; }
    else { cols = Math.max(1, Math.round(reps * w / TILE)); k = cols * TILE / (reps * vb[2]); rows = 1; cellH = vb[3] * k; }
    if (cols * rows > CAP.layer) throw new Error('This picture is too big: ' + cols + ' x ' + rows + ' pieces (' + CAP.layer + ' at most).');
    if (!giant && cellH > CAP.sideH) throw new Error('This picture is too tall for a side layer (' + Math.round(cellH) + ' px, ' + CAP.sideH + ' at most). Use "Giant map" for it.');
    if (!giant && cols > 40) throw new Error('This layer is too long: ' + cols + ' pieces (40 at most). Make "Length" smaller.');
    var WL = cols * TILE, HL = giant ? rows * CELL_H : cellH, top = 0, bot = cellH, TH = [];
    (opts.things || []).forEach(function (t) {     /* placed pieces: their box in layer pixels */
      var st = opts.stamps && opts.stamps[t.k]; if (!st) return;
      var sc = Math.max(0.05, (+t.s || 100) / 100), tw = st.w * sc, th = st.h * sc;
      TH.push({ st: st, x: +t.x || 0, y: +t.y || 0, w: tw, h: th });
      if (!giant) { top = Math.min(top, t.y - th / 2); bot = Math.max(bot, t.y + th / 2); }
    });
    top = Math.floor(top); bot = Math.ceil(bot);
    if (!giant && bot - top > CAP.sideH) throw new Error('This layer would be too tall with its pieces (' + (bot - top) + ' px, ' + CAP.sideH + ' at most). Move the pieces closer to the picture.');
    var yShift = giant ? 0 : (top + bot) / 2 - cellH / 2;
    if (!giant) cellH = bot - top;
    var boxes = measure(root), ser = new XMLSerializer(), keepAttr = [];
    for (var a = 0; a < root.attributes.length; a++) { var at = root.attributes[a]; if (!/^(width|height|viewBox|x|y|id|preserveAspectRatio|version|class|xml:space|baseProfile)$/.test(at.name) && at.name.indexOf('xmlns') !== 0 && at.name.indexOf('on') !== 0) keepAttr.push(at.name + '="' + at.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"'); }
    var out = [], total = 0;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var ux = vb[0] + c * TILE / k, uy = vb[1] + (giant ? r * cellH : top) / k, uw = (TILE + OVER) / k, uh = (cellH + (giant ? OVER : 0)) / k, pu = PAD / k;   /* the window, in the picture's own units */
      /* the 2 px overlap at the right (and bottom) edge must show what comes next - for the last piece that is the start of
         the map again (it repeats), so a copy shifted by one whole map is added there */
      var body = '', W = vb[2], H = giant ? rows * CELL_H / k : vb[3], shifts = [[0, 0]];
      for (var rp = 1; rp < reps; rp++) shifts.push([rp * vb[2], 0]);           /* a longer layer: the picture again, side by side */
      if (c === cols - 1) shifts.push([cols * TILE / k, 0]);
      if (giant && r === rows - 1) { shifts.push([0, H]); if (c === cols - 1) shifts.push([cols * TILE / k, H]); }
      shifts.forEach(function (sh) {
        var part = '';
        for (var i = 0; i < root.childNodes.length; i++) {
          var n = root.childNodes[i], b = boxes[i];
          if (n.nodeType === 3 || n.nodeType === 8) continue;
          if (n.nodeType === 1 && b && (b[2] + sh[0] < ux - 1 || b[0] + sh[0] > ux + uw + 1 || b[3] + sh[1] < uy - 1 || b[1] + sh[1] > uy + uh + 1)) continue;   /* doesn't touch this piece */
          part += ser.serializeToString(n);
        }
        if (part) body += sh[0] || sh[1] ? '<g transform="translate(' + fx(sh[0]) + ' ' + fx(sh[1]) + ')">' + part + '</g>' : part;
      });
      /* the placed pieces that touch this window (a piece near the end of the layer shows at its start too: the layer repeats) */
      TH.forEach(function (t) {
        [-1, 0, 1].forEach(function (wx) { [-1, 0, 1].forEach(function (wy) {
          if (wy && !giant) return;
          var X = t.x + wx * WL, Y = t.y + wy * HL, x0 = vb[0] + (X - t.w / 2) / k, y0 = vb[1] + (Y - t.h / 2) / k, x1 = x0 + t.w / k, y1 = y0 + t.h / k;
          if (x1 < ux - 1 || x0 > ux + uw + 1 || y1 < uy - 1 || y0 > uy + uh + 1) return;
          var sc = t.w / k / t.st.vb[2];
          body += '<g transform="matrix(' + fx(sc) + ' 0 0 ' + fx(sc) + ' ' + fx(x0 - t.st.vb[0] * sc) + ' ' + fx(y0 - t.st.vb[1] * sc) + ')">' + t.st.inner + '</g>';
        }); });
      });
      var id = 'gwbmc' + r + '_' + c, pw = TILE + OVER + 2 * PAD, ph = cellH + (giant ? OVER : 0) + 2 * PAD;
      /* starts at 0,0 and 1 unit = 1 pixel, so Scratch and G-Warp agree on its size and middle */
      out.push('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + fx(pw) + '" height="' + fx(ph) + '" viewBox="0 0 ' + fx(pw) + ' ' + fx(ph) + '">'
        + '<defs><clipPath id="' + id + '"><rect x="' + fx(ux) + '" y="' + fx(uy) + '" width="' + fx(uw) + '" height="' + fx(uh) + '"/></clipPath></defs>'
        + '<g transform="matrix(' + fx(k) + ' 0 0 ' + fx(k) + ' ' + fx(-(ux - pu) * k) + ' ' + fx(-(uy - pu) * k) + ')"><g clip-path="url(#' + id + ')"' + (keepAttr.length ? ' ' + keepAttr.join(' ') : '') + '>' + body + '</g></g></svg>');
      total += out[out.length - 1].length;
      if (total > CAP.out) throw new Error('This layer is too big (more than ' + (CAP.out / 1e6) + ' MB): the picture has too much inside, or is used too often. Make it simpler or shorter.');
    }
    return { svgs: out, kind: giant ? 'giant' : 'side', cols: cols, rows: rows, n: cols * rows, h: cellH, scale: k * vb[2] / w || 1, pw: TILE + OVER + 2 * PAD, ph: cellH + (giant ? OVER : 0) + 2 * PAD, exact: giant ? (Math.abs(w - cols * TILE) < 0.5 && Math.abs(h - rows * CELL_H) < 0.5) : true, yShift: yShift, reps: reps, pictureH: HL };
  }

  /* ---------- Scratch blocks (plain Scratch 3 JSON, made the same way a Scratch project file stores them) ---------- */
  var seq = 0; function nid() { seq++; return 'gwbm' + Date.now().toString(36) + seq.toString(36); }
  function Blocks(vars) { this.b = {}; this.vars = vars; }
  Blocks.prototype.add = function (op, parent, inputs, fields, shadow, top) { var i = nid(); this.b[i] = { opcode: op, next: null, parent: parent, inputs: inputs || {}, fields: fields || {}, shadow: !!shadow, topLevel: !!top }; return i; };
  Blocks.prototype.V = function (n) { var v = this.vars(n); if (!v) throw new Error('unknown variable ' + n); return v; };
  Blocks.prototype.num = function (e, p, kind) { kind = kind || 4; if (typeof e === 'number') return [1, [kind, String(e)]]; if (e[0] === 'var') { var v = this.V(e[1]); return [3, [12, v[0], v[1]], [kind, '0']]; } return [3, this.expr(e, p), [kind, '0']]; };
  Blocks.prototype.text = function (e, p) { if (typeof e === 'number' || typeof e === 'string') return [1, [10, String(e)]]; if (e[0] === 'var') { var v = this.V(e[1]); return [3, [12, v[0], v[1]], [10, '']]; } return [3, this.expr(e, p), [10, '']]; };
  Blocks.prototype.expr = function (e, p) {
    var op = e[0], i, self = this, two = { '+': 'operator_add', '-': 'operator_subtract', '*': 'operator_multiply', '/': 'operator_divide', 'mod': 'operator_mod' };
    if (two[op]) { i = this.add(two[op], p); this.b[i].inputs = { NUM1: this.num(e[1], i), NUM2: this.num(e[2], i) }; return i; }
    if (op === 'floor' || op === 'abs') { i = this.add('operator_mathop', p, null, { OPERATOR: [op, null] }); this.b[i].inputs = { NUM: this.num(e[1], i) }; return i; }
    if (op === '<' || op === '>') { i = this.add(op === '<' ? 'operator_lt' : 'operator_gt', p); this.b[i].inputs = { OPERAND1: this.text(e[1], i), OPERAND2: this.text(e[2], i) }; return i; }
    if (op === 'or' || op === 'and') { i = this.add('operator_' + op, p); this.b[i].inputs = { OPERAND1: [2, this.expr(e[1], i)], OPERAND2: [2, this.expr(e[2], i)] }; return i; }
    if (op === '=') { i = this.add('operator_equals', p); this.b[i].inputs = { OPERAND1: this.text(e[1], i), OPERAND2: this.text(e[2], i) }; return i; }
    if (op === 'round') { i = this.add('operator_round', p); this.b[i].inputs = { NUM: this.num(e[1], i) }; return i; }
    if (op === 'join') { i = this.add('operator_join', p); this.b[i].inputs = { STRING1: this.text(e[1], i), STRING2: this.text(e[2], i) }; return i; }
    if (op === 'arg') return this.add('argument_reporter_string_number', p, null, { VALUE: [e[1], null] });
    if (op === 'key') { i = this.add('sensing_keypressed', p); var m = this.add('sensing_keyoptions', i, null, { KEY_OPTION: [e[1], null] }, true); this.b[i].inputs = { KEY_OPTION: [1, m] }; return i; }
    throw new Error('expr ' + op);
  };
  Blocks.prototype.stmt = function (s, p) {
    var op = s[0], i, v, m;
    if (op === 'set' || op === 'change') { v = this.V(s[1]); i = this.add(op === 'set' ? 'data_setvariableto' : 'data_changevariableby', p, null, { VARIABLE: [v[0], v[1]] }); this.b[i].inputs = { VALUE: op === 'set' ? this.text(s[2], i) : this.num(s[2], i) }; return i; }
    if (op === 'if') { i = this.add('control_if', p); this.b[i].inputs = { CONDITION: [2, this.expr(s[1], i)], SUBSTACK: [2, this.seq(s[2], i)] }; return i; }
    if (op === 'ifelse') { i = this.add('control_if_else', p); this.b[i].inputs = { CONDITION: [2, this.expr(s[1], i)], SUBSTACK: [2, this.seq(s[2], i)], SUBSTACK2: [2, this.seq(s[3], i)] }; return i; }
    if (op === 'forever') { i = this.add('control_forever', p); this.b[i].inputs = { SUBSTACK: [2, this.seq(s[1], i)] }; return i; }
    if (op === 'goto') { i = this.add('motion_gotoxy', p); this.b[i].inputs = { X: this.num(s[1], i), Y: this.num(s[2], i) }; return i; }
    if (op === 'costume') { i = this.add('looks_switchcostumeto', p); m = this.add('looks_costume', i, null, { COSTUME: [s[2], null] }, true); this.b[i].inputs = { COSTUME: [3, this.expr(s[1], i), m] }; return i; }
    if (op === 'show' || op === 'hide') return this.add('looks_' + op, p);
    if (op === 'point') { i = this.add('motion_pointindirection', p); this.b[i].inputs = { DIRECTION: [1, [8, String(s[1])]] }; return i; }   /* 2.0.0: the example jet points where it flies */
    if (op === 'broadcast') { i = this.add('event_broadcast', p); this.b[i].inputs = { BROADCAST_INPUT: [1, [11, s[1], bcid(s[1])]] }; return i; }
    if (op === 'clone') { i = this.add('control_create_clone_of', p); m = this.add('control_create_clone_of_menu', i, null, { CLONE_OPTION: ['_myself_', null] }, true); this.b[i].inputs = { CLONE_OPTION: [1, m] }; return i; }
    throw new Error('stmt ' + op);
  };
  Blocks.prototype.seq = function (list, p) { var first = null, prev = null, self = this; list.forEach(function (s) { var i = self.stmt(s, prev || p); if (prev) self.b[prev].next = i; else first = i; prev = i; }); return first; };
  Blocks.prototype.script = function (hat, list, x, y, note, comments) {
    var hf = Array.isArray(hat) ? hat : [hat, null], h = this.add(hf[0], null, null, hf[1], false, true); this.b[h].x = x; this.b[h].y = y; this.b[h].next = this.seq(list, h);
    if (note) { var c = nid(); comments[c] = { blockId: h, x: x + 470, y: y, width: 330, height: 60 + 17 * Math.ceil(note.length / 44), minimized: false, text: note }; this.b[h].comment = c; }
    return h;
  };

  /* a My Block: define <proccode> with number/text inputs (argNames), "run without screen refresh" = warp */
  Blocks.prototype.define = function (proccode, argNames, warp, list, x, y, note, comments) {
    var self = this, d = this.add('procedures_definition', null, null, null, false, true), pk = this.add('procedures_prototype', d, null, null, true), ids = argNames.map(function () { return nid(); }), ins = {};
    argNames.forEach(function (nm, k) { ins[ids[k]] = [1, self.add('argument_reporter_string_number', pk, null, { VALUE: [nm, null] }, true)]; });
    this.b[pk].inputs = ins;
    this.b[pk].mutation = { tagName: 'mutation', children: [], proccode: proccode, argumentids: JSON.stringify(ids), argumentnames: JSON.stringify(argNames), argumentdefaults: JSON.stringify(argNames.map(function () { return ''; })), warp: warp ? 'true' : 'false' };
    this.b[d].inputs = { custom_block: [1, pk] }; this.b[d].x = x; this.b[d].y = y; this.b[d].next = this.seq(list, d);
    if (note) { var c = nid(); comments[c] = { blockId: d, x: x + 470, y: y, width: 330, height: 60 + 17 * Math.ceil(note.length / 44), minimized: false, text: note }; this.b[d].comment = c; }
    return d;
  };
  var DRAW = 'map: draw';
  function bcid(name) { return 'gwbc-' + String(name).replace(/[^a-z0-9]+/gi, '-'); }
  function onDraw() { return ['event_whenbroadcastreceived', { BROADCAST_OPTION: [DRAW, bcid(DRAW)] }]; }

  /* the code of one layer.
     side : this sprite + 1 clone side by side (tile 0 / tile 1) always cover the stage; hidden when above / below the stage.
     giant: this sprite + 3 clones in a 2 x 2 square (tile x / tile y) always cover the stage, in X and Y. */
  function layerScripts(L, P, vars) {
    var B = new Blocks(vars), comments = {}, V = function (x) { return ['var', x]; };
    if (P.kind === 'giant') {
      var W = P.cols * TILE, H = P.rows * CELL_H;
      var place = [
        ['set', 'scroll x', ['mod', ['*', V('cam x'), L.speed], W]],
        ['set', 'scroll y', ['mod', ['*', V('cam y'), L.speedY], H]],
        ['costume', ['+', ['+', ['*', ['-', P.rows - 1, ['mod', ['+', ['floor', ['/', V('scroll y'), CELL_H]], V('tile y')], P.rows]], P.cols],
          ['mod', ['+', ['floor', ['/', V('scroll x'), TILE]], V('tile x')], P.cols]], 1], 'piece 1'],
        ['goto', ['-', ['*', V('tile x'), TILE], ['mod', V('scroll x'), TILE]], ['-', ['*', V('tile y'), CELL_H], ['mod', V('scroll y'), CELL_H]]]
      ];
      B.script('event_whenflagclicked', [['show'], ['set', 'tile x', 1], ['set', 'tile y', 0], ['clone'], ['set', 'tile y', 1], ['clone'], ['set', 'tile x', 0], ['clone'], ['set', 'tile y', 0]], 40, 40,
        'Giant map "' + L.name + '": ' + P.cols + ' x ' + P.rows + ' pieces of 480 x 360 (costumes "piece 1".., row by row from the top). '
        + 'This sprite and 3 clones make a 2 x 2 square (tile x / tile y) that always covers the stage. The map repeats for ever in X and Y. '
        + 'Camera 0, 0 = the middle of the bottom-left piece. Move the camera by changing "cam x" / "cam y" in your own code.', comments);
      B.script(onDraw(), place, 40, 420,
        'Runs every frame for this sprite and its clones ("map: draw" comes from the Stage after the camera moved). '
        + 'scroll x / scroll y = how far the map has moved (wraps round the whole map). Each copy shows the piece under its corner of the square.', comments);
      return { blocks: B.b, comments: comments };
    }
    var n = P.cols, ph = P.h;
    var place2 = [
      ['set', 'scroll', ['mod', ['*', V('cam x'), L.speed], n * TILE]],
      ['costume', ['+', ['mod', ['+', ['floor', ['/', V('scroll'), TILE]], V('tile')], n], 1], 'piece 1'],
      ['set', 'ypos', ['-', L.y, ['*', V('cam y'), L.speedY]]],
      ['goto', ['-', ['*', V('tile'), TILE], ['mod', V('scroll'), TILE]], V('ypos')],
      ['ifelse', ['or', ['<', ['+', V('ypos'), ph / 2], -180], ['>', ['-', V('ypos'), ph / 2], 180]], [['hide']], [['show']]]
    ];
    B.script('event_whenflagclicked', [['set', 'tile', 1], ['clone'], ['set', 'tile', 0]], 40, 40,
      'Big map layer "' + L.name + '": follows the camera at ' + L.speed + ' x its speed (1 = moves with the world, 0 = stays still). '
      + 'This sprite and one clone sit side by side (tile 0 and tile 1), so the ' + n + '-piece picture covers the stage at any camera position '
      + 'and repeats for ever. Move the camera by changing "cam x" and "cam y" in your own code.', comments);
    B.script(onDraw(), place2, 40, 360,
      'Runs every frame for this sprite and its clone ("map: draw" comes from the Stage after the camera moved). '
      + 'scroll = how far this layer has moved (wraps round the whole picture). The piece shown = the 480-wide piece under the camera. '
      + 'Hidden when fully above or below the stage.', comments);
    return { blocks: B.b, comments: comments };
  }
  /* the Stage sends "map: draw" every frame. Sprites run their own code first (and the player moves the camera), then
     everything on the map draws with the same camera, so the map and the sprites never slide against each other. */
  function stageScripts(vars) {
    var B = new Blocks(vars), comments = {};
    B.script('event_whenflagclicked', [['forever', [['broadcast', DRAW]]]], 40, 40,
      'BIG MAP: every frame this tells the map layers and the world sprites to draw ("map: draw"), after your sprites have moved '
      + 'and the camera has followed. So everything uses the same camera and nothing slides. Keep this script.', comments);
    return { blocks: B.b, comments: comments };
  }
  /* a sprite that lives in the world: "world x" / "world y" instead of x / y. role 'player' also moves the camera. */
  function worldScripts(role, o, vars) {
    var B = new Blocks(vars), comments = {}, V = function (x) { return ['var', x]; }, half = ['/', V('world width'), 2], m = Math.max(0, Math.round(o.margin || 0));
    var wrapDx = ['-', ['mod', ['+', ['-', V('world x'), V('cam x')], half], V('world width')], half];
    var start = [['set', 'world x', o.x], ['set', 'world y', o.y], ['set', 'hidden', 0]];
    if (role === 'player') {
      B.script('event_whenflagclicked', start.concat([['set', 'cam x', ['mod', V('world x'), V('world width')]], ['set', 'cam y', V('world y')], ['if', ['<', V('cam y'), 0], [['set', 'cam y', 0]]],
        ['forever', [['set', 'world x', ['mod', V('world x'), V('world width')]],
          ['change', 'cam x', ['*', wrapDx, o.follow]], ['set', 'cam x', ['mod', V('cam x'), V('world width')]],
          ['change', 'cam y', ['*', ['-', V('world y'), V('cam y')], o.follow]], ['if', ['<', V('cam y'), 0], [['set', 'cam y', 0]]]]]]), 40, 40,
        'PLAYER: the camera follows this sprite (' + (o.follow >= 1 ? 'locked' : 'smoothly, ' + o.follow + ' of the way each frame') + '). '
        + 'Move it with "change world x / world y" (not x / y): the map draws it on the stage. The world wraps: world x goes from 0 to "world width". '
        + 'The camera never goes below y 0 (the ground); delete that "if" if your world goes down.', comments);
      if (o.keys) B.script('event_whenflagclicked', [['forever', [['if', ['key', 'right arrow'], [['change', 'world x', 6]].concat(o.face ? [['point', 90]] : [])], ['if', ['key', 'left arrow'], [['change', 'world x', -6]].concat(o.face ? [['point', -90]] : [])],
        ['if', ['key', 'up arrow'], [['change', 'world y', 6]]], ['if', ['key', 'down arrow'], [['change', 'world y', -6]]]]]], 40, 560,
        'TRY-OUT: the arrow keys move the player so you can test the map right away. Delete this script when you write your own movement '
        + '(change world x / world y).', comments);
    } else {
      B.script('event_whenflagclicked', start, 40, 40,
        'WORLD OBJECT: lives on the map at world x / world y (starts where it was when the map code was added). Move it with '
        + '"change world x / world y". Clones keep their own world x / world y. To hide it, set "hidden" to 1 (the hide block alone '
        + 'would be undone by the map). To chase the player, use the sensing block ([world x] of [your player]).', comments);
    }
    B.script(onDraw(), [['set', 'screen x', wrapDx], ['set', 'screen y', ['-', V('world y'), V('cam y')]],
      ['ifelse', ['or', ['or', ['>', V('hidden'), 0], ['>', ['abs', V('screen x')], 240 + m]], ['>', ['abs', V('screen y')], 180 + m]],
        [['hide']], [['goto', V('screen x'), V('screen y')], ['show']]]], 40, role === 'player' ? (o.keys ? 820 : 560) : 300,
      'Runs every frame ("map: draw"): puts this sprite on the stage where its world spot is, seen from the camera. '
      + 'Hidden when it is off the stage (' + m + ' = half its size, so it never gets stuck at the edge).', comments);
    return { blocks: B.b, comments: comments };
  }
  function cameraScripts(vars, W) {
    var B = new Blocks(vars), comments = {}, V = function (x) { return ['var', x]; };
    B.script('event_whenflagclicked', [['set', 'cam x', 0], ['set', 'cam y', 0], ['set', 'world width', W], ['forever', [
      ['if', ['key', 'right arrow'], [['change', 'cam x', 8]]], ['if', ['key', 'left arrow'], [['change', 'cam x', -8]]],
      ['if', ['key', 'up arrow'], [['change', 'cam y', 6]]], ['if', ['key', 'down arrow'], [['change', 'cam y', -6]]],
      ['if', ['<', V('cam y'), 0], [['set', 'cam y', 0]]],
      ['if', ['>', V('cam x'), V('world width')], [['change', 'cam x', ['-', 0, V('world width')]]]], ['if', ['<', V('cam x'), 0], [['change', 'cam x', V('world width')]]]
    ]]], 40, 40, 'TEST CAMERA: arrow keys move the camera so you can try the map right away. When your player moves the camera '
      + '(for example: set cam x to your player\'s world x), delete this sprite. The world wraps: cam x goes from 0 to "world width".', comments);
    return { blocks: B.b, comments: comments };
  }
  /* world width that makes every layer line up again when the world wraps (W x speed must be a whole number of pictures) */
  function aligned(W, layers) { return layers.every(function (L) { var r = mod(W * L.speed, L.n * TILE); return r < 0.01 || L.n * TILE - r < 0.01; }); }   /* L.n = pieces across */
  function fixWidth(W, layers) { W = Math.max(TILE, Math.round(W / TILE) * TILE); for (var t = 0; t < 400; t++) { if (aligned(W + t * TILE, layers)) return W + t * TILE; } return null; }

  /* ---------- add to the project ---------- */
  function hex() { var s = ''; for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16); return s; }
  /* does this sprite (index) already have code that sends or answers "map: draw"? */
  function hasMapDraw(owner) {
    var ws = by('workspaceCanvas'); if (!ws || owner == null || owner < 0) return false;
    return [].some.call(ws.querySelectorAll('.block-stack'), function (st) { return st.dataset.owner === String(owner) && [].some.call(st.querySelectorAll('select'), function (x) { return x.value === DRAW; }); });
  }
  function margin(s) {     /* how far past the stage edge the sprite's middle can go before it must hide (Scratch keeps 15 px of a sprite on the stage) */
    try { var b = window.GW && GW.spriteBounds && GW.spriteBounds(s), w = b.right - b.left, h = b.top - b.bottom; if (isFinite(w) && isFinite(h) && w > 0 && h > 0) return Math.max(0, Math.ceil(Math.max(w, h) / 2) - Math.min(15, Math.floor(Math.min(w, h) / 2))); } catch (e) {}
    return 40;
  }
  /* people: [{ index, role: 'player' | 'object', follow (0..1), keys }] - code added to the project's own sprites */
  function add(layers, W, withCamera, people) {
    var api = window.GW_V1580_SB3; if (!api || !api.addSprites) return Promise.reject(new Error('This ZapWarp version cannot add sprites yet.'));
    layers = layers || []; people = people || [];
    var E = window.Engine, stageVars = {}, gv = {}; [['cam x', 0], ['cam y', 0], ['world width', W]].forEach(function (p) { var i = nid(); stageVars[i] = p; gv[p[0]] = [p[0], i]; });
    var proxy = -1; try { proxy = window.GW_STAGE_SELECT && GW_STAGE_SELECT.proxyIdx ? GW_STAGE_SELECT.proxyIdx() : -1; } catch (e) {}
    var sc = hasMapDraw(proxy) ? { blocks: {}, comments: {} } : stageScripts(function (n) { return gv[n]; }), skipped = [];
    var files = {}, bc = {}; bc[bcid(DRAW)] = DRAW;
    var targets = [{ isStage: true, name: 'Stage', variables: stageVars, lists: {}, broadcasts: bc, blocks: sc.blocks, comments: sc.comments, costumes: [], sounds: [] }];
    people.forEach(function (P0) {
      if (P0.jet) {        /* 2.0.0: the example jet - a new sprite, the player (arrow keys fly it, the camera follows it) */
        var jl = {}, jloc = {}, jid = hex();
        ['world x', 'world y', 'hidden', 'screen x', 'screen y'].forEach(function (n) { var i = nid(); jl[i] = [n, 0]; jloc[n] = [n, i]; });
        var jc = worldScripts('player', { x: Math.round(+P0.x || 0), y: Math.round(+P0.y || 0), margin: 40, follow: Math.max(0.01, Math.min(1, +P0.follow || 1)), keys: P0.keys !== false, face: true }, function (n) { return jloc[n] || gv[n]; });
        files[jid + '.svg'] = JET;
        targets.push({ isStage: false, name: 'Jet', variables: jl, lists: {}, blocks: jc.blocks, comments: jc.comments, sounds: [],
          costumes: [{ name: 'jet', assetId: jid, md5ext: jid + '.svg', dataFormat: 'svg', bitmapResolution: 1, rotationCenterX: 36, rotationCenterY: 17 }],
          currentCostume: 0, visible: true, x: Math.round(+P0.x || 0), y: Math.round(+P0.y || 0), size: 100, direction: 90, draggable: false, rotationStyle: 'left-right', layerOrder: 10, volume: 100 });
        return;
      }
      var s = E.sprites[P0.index]; if (!s || s.isClone || s.stageProxy) return;
      if (hasMapDraw(P0.index)) { skipped.push(s.name); return; }
      var lv = {}, local = {};
      ['world x', 'world y', 'hidden', 'screen x', 'screen y'].forEach(function (n) { var i = nid(); lv[i] = [n, 0]; local[n] = [n, i]; });
      var sx = P0.x != null ? +P0.x : +s.x, sy = P0.y != null ? +P0.y : +s.y;     /* 2.0.0: where it was dragged on the map */
      var code = worldScripts(P0.role, { x: Math.round(sx || 0), y: Math.round(sy || 0), margin: margin(s), follow: Math.max(0.01, Math.min(1, +P0.follow || 1)), keys: !!P0.keys }, function (n) { return local[n] || gv[n]; });
      targets.push({ isStage: false, gwSprite: P0.index, name: s.name, variables: lv, lists: {}, blocks: code.blocks, comments: code.comments, costumes: [], sounds: [] });
    });
    layers.forEach(function (L, li) {
      var P = L.pieces, lv = {}, local = {};
      (P.kind === 'giant' ? ['tile x', 'tile y', 'scroll x', 'scroll y'] : ['tile', 'scroll', 'ypos']).forEach(function (n) { var i = nid(); lv[i] = [n, 0]; local[n] = [n, i]; });
      var ly = Math.round((L.y - (P.yShift || 0)) * 100) / 100;      /* 2.0.0: a layer that grew for its pieces keeps its picture where it was */
      var code = layerScripts({ name: L.name, speed: L.speed, y: ly, speedY: L.speedY }, P, function (n) { return local[n] || gv[n]; });
      var cos = P.svgs.map(function (svg, k) { var id = hex(); files[id + '.svg'] = svg; return { name: 'piece ' + (k + 1), assetId: id, md5ext: id + '.svg', dataFormat: 'svg', bitmapResolution: 1, rotationCenterX: P.pw / 2, rotationCenterY: P.ph / 2 }; });
      targets.push({ isStage: false, name: 'Map: ' + L.name, variables: lv, lists: {}, blocks: code.blocks, comments: code.comments, costumes: cos, sounds: [],
        currentCostume: 0, visible: true, x: 0, y: P.kind === 'giant' ? 0 : ly, size: 100, direction: 90, draggable: false, rotationStyle: "don't rotate", layerOrder: -1000 + li, volume: 100 });
    });
    if (withCamera) {
      var c = cameraScripts(function (n) { return gv[n]; }, W), cid = hex();
      files[cid + '.svg'] = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="none" stroke="#a78bfa" stroke-width="2"/><path d="M10 4v12M4 10h12" stroke="#a78bfa" stroke-width="2"/></svg>';
      targets.push({ isStage: false, name: 'Camera (test)', variables: {}, lists: {}, blocks: c.blocks, comments: c.comments, sounds: [],
        costumes: [{ name: 'camera', assetId: cid, md5ext: cid + '.svg', dataFormat: 'svg', bitmapResolution: 1, rotationCenterX: 10, rotationCenterY: 10 }],
        currentCostume: 0, visible: false, x: 0, y: 0, size: 100, direction: 90, draggable: false, rotationStyle: 'all around', layerOrder: -2000, volume: 100 });
    }
    return api.addSprites({ targets: targets }, files).then(function (r) {
      (r && r.sprites || []).forEach(function (i) { var sp = window.Engine.sprites[i]; if (sp) sp.__gwBigmap = true; });
      if (layers.length) try { var G = window.GW_VARS ? GW_VARS.globals() : window.Engine.variables; G['world width'] = W; } catch (e) {}   /* the newest map sets the world width */
      r = r || {}; r.skipped = skipped; return r;
    });
  }
  /* Undo / redo: G-Warp's undo brings back the scripts and variables but not the list of sprites, so undoing "Add to project"
     would leave map sprites without their code. The sprites this tool made are taken out on undo and put back on redo. */
  var stash = {};
  function wrapUndo(n) {
    var G = window.GW8; if (!G || !G.restore) { if (n < 120) setTimeout(function () { wrapUndo(n + 1); }, 250); return; }
    if (G.restore.__gwbm) return;
    var R0 = G.restore;
    G.restore = function (snap) {
      try {
        var E = window.Engine, names = snap && Array.isArray(snap.spriteState) ? snap.spriteState.map(function (x) { return x.name; }) : null;
        if (E && E.sprites && names) {
          for (var i = E.sprites.length - 1; i >= 0; i--) { var sp = E.sprites[i]; if (sp && sp.__gwBigmap && !sp.isClone && names.indexOf(sp.name) < 0) { stash[sp.name] = sp; E.sprites.splice(i, 1); } }
          names.forEach(function (nm, k) {
            if (!stash[nm] || E.sprites.some(function (x) { return x.name === nm; })) return;
            var at = Math.min(k, E.sprites.length); while (at > 0 && E.sprites[at - 1] && E.sprites[at - 1].isClone) at--;
            E.sprites.splice(at, 0, stash[nm]); delete stash[nm];
          });
          if (E.activeSpriteIndex >= E.sprites.length || (E.sprites[E.activeSpriteIndex] || {}).isClone) E.activeSpriteIndex = 0;
        }
      } catch (e) { console.warn('[big map undo]', e); }
      return R0.apply(this, arguments);
    };
    G.restore.__gwbm = true;
  }
  wrapUndo(0);

  /* ---------- the window ---------- */
  /* 2.0.0 (9 Dec): a header with the Preview tag and Tutorial, the map + pieces on the left, the settings on the right (they scroll),
     and a bottom row that always shows (Undo / Redo / Start over / Add to project / Close) */
  var CSS = '.gwbm-back{position:fixed;inset:0;z-index:100000;background:rgba(5,6,14,.66);display:flex;align-items:center;justify-content:center;font:13px system-ui,Segoe UI,sans-serif;color:#e6e8f5}'
    + '.gwbm{width:min(1120px,97vw);height:min(780px,95vh);background:#121628;border:1px solid #3b2f6b;border-radius:14px;box-shadow:0 0 0 1px rgba(34,197,94,.22),0 18px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;overflow:hidden}'
    + '.gwbm-hd{display:flex;align-items:center;gap:8px;padding:9px 14px;border-bottom:1px solid #2a2450;background:linear-gradient(90deg,rgba(34,197,94,.16),rgba(139,92,246,.18));font-size:15px;font-weight:700;color:#fff}'
    + '.gwbm-hd .bdg{display:inline-flex;padding:0 6px;height:22px;border-radius:6px;align-items:center;background:#15803d;color:#fff;font-size:12px}.gwbm-hd .nm{font-weight:500;color:#a5a9c9;font-size:13px}.gwbm-hd .sp,.gwbm-ft .sp,.gwbm-tut .sp{flex:1}'
    + '.gw-prev-tag{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;border:1px solid #f59e0b;color:#fcd34d;background:rgba(245,158,11,.12);font:700 10.5px system-ui,sans-serif;letter-spacing:.03em;text-transform:uppercase;line-height:16px}'
    + '.gwbm .x{background:none;border:0;color:#a5a9c9;font-size:17px;cursor:pointer;padding:2px 6px;border-radius:6px}.gwbm .x:hover{color:#fff;background:#2a2450}'
    + '.gwbm-main{flex:1;min-height:0;display:grid;grid-template-columns:506px 1fr}'
    + '.gwbm-view{padding:12px;display:flex;flex-direction:column;gap:7px;min-height:0;overflow:auto}.gwbm-view>*{flex:none}.gwbm-view canvas{width:480px;height:360px;border-radius:8px;border:1px solid #2a2f4d;cursor:grab;touch-action:none;background:#7dd3fc;outline:none}'
    + '.gwbm-view canvas:focus-visible{border-color:#4ade80}.gwbm-hint{color:#a5a9c9;font-size:12.5px;max-width:480px;min-height:17px}.gwbm-hint b{color:#e6e8f5}.gwbm-cam{color:#c9cce6;font-variant-numeric:tabular-nums}'
    + '.gwbm-side{border-left:1px solid #2a2450;padding:10px 12px;display:flex;flex-direction:column;gap:7px;min-width:0;min-height:0;overflow:auto}.gwbm-side>*{flex:none}'
    + '.gwbm-people{display:flex;flex-direction:column;gap:4px}.gwbm-who{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.gwbm-sec{color:#86efac;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.04em;margin-top:2px}.gwbm-sec small{color:#8e93b5;font-weight:500;text-transform:none;letter-spacing:0}'
    + '.gwbm-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.gwbm-row label{color:#c9cce6}.gwbm-selrow input[type=range]{width:120px;accent-color:#22c55e}'
    + '.gwbm input[type=number]{width:62px;background:#0b0e1c;color:#fff;border:1px solid #2f3456;border-radius:6px;padding:2px 4px;font:inherit}'
    + '.gwbm select{background:#0b0e1c;color:#fff;border:1px solid #2f3456;border-radius:6px;padding:3px;max-width:210px;font:inherit}'
    + '.gwbm-layers{display:flex;flex-direction:column;gap:6px}'
    + '.gwbm-layer{border:1px solid #262b48;border-radius:8px;padding:6px;display:grid;grid-template-columns:1fr auto;gap:4px 8px;background:#0f1324}'
    + '.gwbm-layer .top{grid-column:1/-1;display:flex;gap:5px;align-items:center}.gwbm-layer .top input[type=text]{flex:1;min-width:0;background:#0b0e1c;color:#fff;border:1px solid #2f3456;border-radius:6px;padding:2px 6px;font:inherit}'
    + '.gwbm-layer .nums{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;color:#a5a9c9;font-size:12px}.gwbm-layer .nums label{display:flex;gap:4px;align-items:center}.gwbm-layer .nums input[type=number]{width:54px}'
    + '.gwbm-layer .info,.gwbm .info{grid-column:1/-1;color:#8e93b5;font-size:11.5px}'
    + '.gwbm-pal{display:flex;flex-wrap:wrap;gap:5px;max-height:162px;overflow:auto;padding:5px;border:1px solid #262b48;border-radius:8px;background:#0f1324}'
    + '.gwbm-palh{flex:1 1 100%;color:#8e93b5;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;padding:2px 2px 0}'
    + '.gwbm button.gwbm-st{flex-direction:column;width:66px;height:62px;padding:3px;gap:2px;font-size:10.5px;justify-content:center}.gwbm-st img{width:56px;height:36px;object-fit:contain;pointer-events:none}'
    + '.gwbm-st span{max-width:60px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gwbm button.gwbm-st[aria-selected=true]{background:#14532d;border-color:#4ade80;box-shadow:0 0 0 2px rgba(74,222,128,.35)}'
    + '.gwbm button{border:1px solid #3b3270;background:#1d1838;color:#fff;border-radius:8px;padding:5px 9px;cursor:pointer;font:inherit;display:inline-flex;align-items:center;gap:6px}'
    + '.gwbm button:hover{border-color:#22c55e}.gwbm button:focus-visible,.gwbm select:focus-visible,.gwbm input:focus-visible{outline:2px solid #4ade80;outline-offset:1px}'
    + '.gwbm button.go{background:#15803d;border-color:#22c55e;font-weight:700}.gwbm button.small{padding:3px 8px;font-size:12px}.gwbm button.icon{padding:3px 6px}.gwbm button:disabled{opacity:.45;cursor:default}'
    + '.gwbm-tut{position:sticky;top:-10px;z-index:2;border:1px solid #f59e0b;border-radius:10px;background:linear-gradient(180deg,#2b2314,#1a1724);padding:8px 10px;box-shadow:0 6px 14px rgba(0,0,0,.45)}'
    + '.gwbm-tut .hd{display:flex;align-items:center;gap:7px;color:#fcd34d}.gwbm-tut .hd .n{color:#a5a9c9;font-size:12px}.gwbm-tut .hd .x{margin-left:auto}'
    + '.gwbm-tut p{margin:6px 0;line-height:1.4}.gwbm-tut p b{color:#fff}.gwbm-tut .ok{color:#4ade80;font-weight:700}'
    + '.gwbm-tut .dots{display:flex;align-items:center;gap:5px}.gwbm-tut .dots i{width:8px;height:8px;border-radius:50%;background:#2f3456}.gwbm-tut .dots i.d{background:#22c55e}.gwbm-tut .dots i.c{background:#f59e0b;box-shadow:0 0 6px #f59e0b}'
    + '.gwbm-glow{outline:2px solid #f59e0b!important;outline-offset:2px;animation:gwbmGlow 1.2s ease-in-out infinite}@keyframes gwbmGlow{50%{outline-color:rgba(245,158,11,.25)}}'
    + '.gwbm-ft{display:flex;gap:6px;align-items:center;padding:8px 12px;border-top:1px solid #2a2450;background:#0f1324;flex-wrap:wrap}'
    + '.gwbm-warn{color:#fcd34d;font-size:12px}.gwbm-err{color:#fca5a5;font-size:12px}'
    + '.gwbm-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#14532d;color:#fff;border:1px solid #22c55e;border-radius:10px;padding:8px 14px;z-index:100001;font:13px system-ui,sans-serif}'
    + '@media (prefers-reduced-motion:reduce){.gwbm-glow{animation:none}}'
    + '@media (max-width:900px){.gwbm-main{grid-template-columns:1fr;overflow:auto}.gwbm-side{border-left:0;border-top:1px solid #2a2450;overflow:visible}.gwbm-view{overflow:visible}}';
  function ensureCss() { if (by('gwbmCss')) return; var s = document.createElement('style'); s.id = 'gwbmCss'; s.textContent = CSS; document.head.appendChild(s); }
  function el(tag, a, kids) { var e = document.createElement(tag); if (a) for (var k in a) { if (k === 'text') e.textContent = a[k]; else if (k === 'html') e.innerHTML = a[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), a[k]); else e.setAttribute(k, a[k]); } (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
  function ic(n) { return el('i', { class: 'fa-solid ' + n, 'aria-hidden': 'true' }); }
  function btn(text, icon, title, cls) { return el('button', { type: 'button', class: cls || '', title: title || text }, [icon ? ic(icon) : null, text ? el('span', { text: text }) : null]); }

  function bigEnough(svg) { try { var d = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, vb = (d.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number), w = parseFloat(d.getAttribute('width')) || vb[2], h = parseFloat(d.getAttribute('height')) || vb[3]; return w > 720 && h > 540; } catch (e) { return false; } }
  /* every vector picture in the project, plus the examples */
  function sources() {
    var E = window.Engine || {}, out = [];
    Object.keys(EXAMPLES).forEach(function (n) { out.push({ key: 'ex:' + n, label: 'Example: ' + n, group: 'Examples', svg: EXAMPLES[n], name: n }); });
    (E.backdrops || []).forEach(function (b, i) { if (b && b.svg) out.push({ key: 'bd:' + i, label: b.name, group: 'Backdrops', svg: b.svg, name: b.name }); });
    (E.sprites || []).forEach(function (s, si) { if (s.stageProxy) return; (s.costumes || []).forEach(function (c, ci) { if (c && c.svg) out.push({ key: 'sp:' + si + ':' + ci, label: s.name + ' / ' + c.name, group: 'Sprite: ' + s.name, svg: c.svg, name: c.name }); }); });
    return out;
  }

  /* ---------- 2.0.0: example pieces for the map maker (G-Warp's own drawings) and the example jet ---------- */
  var X = 'xmlns="http://www.w3.org/2000/svg"';
  var STAMPS = {
    'Tree': '<svg ' + X + ' width="80" height="110" viewBox="0 0 80 110"><rect x="34" y="66" width="12" height="44" rx="3" fill="#7c4a24"/><circle cx="40" cy="42" r="30" fill="#16a34a"/><circle cx="22" cy="58" r="18" fill="#15803d"/><circle cx="58" cy="58" r="18" fill="#15803d"/><circle cx="31" cy="32" r="8" fill="#4ade80" opacity=".6"/></svg>',
    'Pine': '<svg ' + X + ' width="60" height="120" viewBox="0 0 60 120"><rect x="25" y="96" width="10" height="24" fill="#6b3f1f"/><path d="M30 4 L52 46 L40 46 L56 74 L38 74 L58 100 L2 100 L22 74 L4 74 L20 46 L8 46 Z" fill="#166534"/><path d="M30 4 L40 24 L30 30 Z" fill="#22c55e" opacity=".5"/></svg>',
    'Bush': '<svg ' + X + ' width="90" height="50" viewBox="0 0 90 50"><ellipse cx="45" cy="36" rx="44" ry="14" fill="#15803d"/><circle cx="28" cy="27" r="16" fill="#16a34a"/><circle cx="52" cy="21" r="18" fill="#22c55e"/><circle cx="71" cy="31" r="12" fill="#16a34a"/></svg>',
    'Rock': '<svg ' + X + ' width="80" height="50" viewBox="0 0 80 50"><path d="M3 49 L13 21 L32 8 L54 12 L72 26 L78 49 Z" fill="#64748b"/><path d="M13 21 L32 8 L40 22 L24 30 Z" fill="#94a3b8"/><path d="M54 12 L72 26 L56 31 Z" fill="#475569"/></svg>',
    'House': '<svg ' + X + ' width="110" height="100" viewBox="0 0 110 100"><rect x="12" y="44" width="86" height="56" fill="#f59e0b"/><path d="M4 48 L55 6 L106 48 Z" fill="#b91c1c"/><rect x="44" y="66" width="22" height="34" rx="2" fill="#7c2d12"/><rect x="20" y="58" width="16" height="14" fill="#bae6fd"/><rect x="74" y="58" width="16" height="14" fill="#bae6fd"/></svg>',
    'Tower': '<svg ' + X + ' width="70" height="170" viewBox="0 0 70 170"><rect x="5" y="10" width="60" height="160" fill="#334155"/><rect x="2" y="4" width="66" height="9" fill="#475569"/><g fill="#fde68a" opacity=".9"><rect x="14" y="24" width="10" height="12"/><rect x="46" y="24" width="10" height="12"/><rect x="30" y="48" width="10" height="12"/><rect x="14" y="72" width="10" height="12"/><rect x="46" y="72" width="10" height="12"/><rect x="30" y="96" width="10" height="12"/><rect x="14" y="120" width="10" height="12"/><rect x="46" y="120" width="10" height="12"/></g><rect x="27" y="146" width="16" height="24" fill="#1e293b"/></svg>',
    'Crate': '<svg ' + X + ' width="50" height="50" viewBox="0 0 50 50"><rect x="2" y="2" width="46" height="46" rx="3" fill="#b45309"/><path d="M7 7 L43 43 M43 7 L7 43" stroke="#78350f" stroke-width="5"/><rect x="2" y="2" width="46" height="46" rx="3" fill="none" stroke="#78350f" stroke-width="4"/></svg>',
    'Platform': '<svg ' + X + ' width="120" height="26" viewBox="0 0 120 26"><rect x="0" y="2" width="120" height="24" rx="6" fill="#6d28d9"/><rect x="0" y="0" width="120" height="9" rx="4" fill="#a78bfa"/></svg>',
    'Coin': '<svg ' + X + ' width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#facc15" stroke="#ca8a04" stroke-width="3"/><rect x="12" y="8" width="6" height="14" rx="2" fill="#fde68a"/></svg>',
    'Star': '<svg ' + X + ' width="40" height="40" viewBox="0 0 40 40"><path d="M20 2 L25 14 L38 15 L28 24 L31 37 L20 30 L9 37 L12 24 L2 15 L15 14 Z" fill="#fbbf24" stroke="#d97706" stroke-width="2" stroke-linejoin="round"/></svg>',
    'Balloon': '<svg ' + X + ' width="40" height="80" viewBox="0 0 40 80"><path d="M20 50 Q23 64 18 80" stroke="#e2e8f0" stroke-width="1.5" fill="none"/><ellipse cx="20" cy="24" rx="18" ry="23" fill="#ef4444"/><path d="M16 46 L24 46 L20 52 Z" fill="#b91c1c"/><ellipse cx="13" cy="16" rx="4" ry="7" fill="#fca5a5"/></svg>',
    'Cloud': '<svg ' + X + ' width="100" height="50" viewBox="0 0 100 50"><ellipse cx="50" cy="34" rx="46" ry="15" fill="#ffffff"/><circle cx="34" cy="26" r="17" fill="#ffffff"/><circle cx="60" cy="20" r="20" fill="#ffffff"/><ellipse cx="50" cy="44" rx="40" ry="5" fill="#dbeafe"/></svg>'
  };
  var JET = '<svg ' + X + ' width="72" height="34" viewBox="0 0 72 34"><path d="M7 18 L2 4 L12 4 L24 15 Z" fill="#6d28d9"/><path d="M4 17 C20 12 44 10 58 12 C66 13 71 16 71 18 C71 21 64 23 56 23 L10 23 C6 23 4 20 4 17 Z" fill="#8b5cf6"/><path d="M44 13 C50 11 57 12 61 15 L46 16 Z" fill="#bae6fd"/><path d="M26 19 L44 19 L35 31 L27 31 Z" fill="#5b21b6"/><path d="M4 16 L-2 19.5 L4 22 Z" fill="#f97316"/></svg>';
  /* a picture as a piece: its size (400 px at most to start), its viewBox and its inside with ids that can't clash with the map's */
  var stampSeq = 0;
  function stampMeta(svg) {
    try {
      var d = new DOMParser().parseFromString(String(svg || ''), 'image/svg+xml'), r = d.documentElement;
      if (!r || r.localName !== 'svg' || d.getElementsByTagName('parsererror').length) return null;
      var vb = (r.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), w = parseFloat(r.getAttribute('width')), h = parseFloat(r.getAttribute('height'));
      if (vb.length !== 4 || vb.some(isNaN) || vb[2] <= 0 || vb[3] <= 0) { if (!(w > 0 && h > 0)) return null; vb = [0, 0, w, h]; }
      if (!(w > 0)) w = vb[2]; if (!(h > 0)) h = vb[3];
      var big = Math.max(w, h); if (big > 400) { w *= 400 / big; h *= 400 / big; }
      var pre = 'gs' + (++stampSeq) + '-', ser = new XMLSerializer(), ids = {}, inner = '';
      [].forEach.call(r.querySelectorAll('[id]'), function (e) { ids[e.id] = 1; e.setAttribute('id', pre + e.id); });
      [].forEach.call(r.childNodes, function (n) { if (n.nodeType === 1 && n.localName !== 'script' && n.localName !== 'metadata') inner += ser.serializeToString(n); });
      if (Object.keys(ids).length) inner = inner.replace(/url\(\s*(['"]?)#([^'")\s]+)\1\s*\)/g, function (m0, q, id) { return ids[id] ? 'url(#' + pre + id + ')' : m0; }).replace(/(xlink:href|href)="#([^"]+)"/g, function (m0, a, id) { return ids[id] ? a + '="#' + pre + id + '"' : m0; });
      var keep = []; for (var a = 0; a < r.attributes.length; a++) { var at = r.attributes[a]; if (!/^(width|height|viewBox|x|y|id|preserveAspectRatio|version|class|xml:space|baseProfile)$/.test(at.name) && at.name.indexOf('xmlns') !== 0 && at.name.indexOf('on') !== 0) keep.push(at.name + '="' + at.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"'); }
      if (keep.length) inner = '<g ' + keep.join(' ') + '>' + inner + '</g>';
      return { svg: String(svg), w: w, h: h, vb: vb, inner: inner };
    } catch (e) { return null; }
  }
  var DKEY = 'gwarp-bigmap-design', TKEY = 'gwarp-bigmap-tutorial', MAXL = 8, MAXT = 300;
  function loadDesign() { try { var o = JSON.parse(localStorage.getItem(DKEY) || 'null'); return o && o.v === 2 && Array.isArray(o.layers) ? o : null; } catch (e) { return null; } }

  var cur = null;
  function close() { if (!cur) return; cancelAnimationFrame(cur.raf); try { cur.save(); } catch (e) {} try { cur.back.remove(); } catch (e) {} (cur.urls || []).forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} }); cur = null; }
  /* 9 Dec (owner: "nothing may collide"): added when the file loads, before the app's own shortcut listeners - while the window
     is open no key reaches them (Delete must not delete a sprite, Ctrl+Z must not undo the costume behind it). Typing still works. */
  function guardKeys(e) { if (!cur) return; try { cur.onKey(e); } catch (x) {} e.stopImmediatePropagation(); }
  window.addEventListener('keydown', guardKeys, true); window.addEventListener('keyup', guardKeys, true);

  function open(first) {
    ensureCss(); close();
    var SRC = sources(), byKey = {}, urls = []; SRC.forEach(function (s) { byKey[s.key] = s; });
    function imgOf(svg) { var im = new Image(); try { var u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); urls.push(u); im.src = u; } catch (e) { im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); } return im; }
    /* the pieces you can place: the examples, then every vector costume / backdrop of the project */
    var ST = {}, stamps = [];
    function addStamp(key, name, svg, group) { var m = stampMeta(svg); if (!m) return; m.key = key; m.name = name; m.group = group; ST[key] = m; stamps.push(m); }
    Object.keys(STAMPS).forEach(function (n) { addStamp('px:' + n, n, STAMPS[n], 'Examples'); });
    SRC.forEach(function (o) { if (o.group !== 'Examples' && o.svg.length < 300000) addStamp('pc:' + o.key, o.label, o.svg, 'Your pictures'); });
    var EXL = [{ key: 'ex:Mountains', kind: 'side', speed: 0.2, y: 20, speedY: 0.25 }, { key: 'ex:Clouds', kind: 'side', speed: 0.4, y: 110, speedY: 0.5 }, { key: 'ex:City', kind: 'side', speed: 0.7, y: -36, speedY: 0.7 }, { key: 'ex:Ground', kind: 'side', speed: 1, y: -180, speedY: 1 }];
    var layers = EXL.map(function (L) { return { key: L.key, kind: L.kind, speed: L.speed, y: L.y, speedY: L.speedY }; }), startNote = '', saved = (first && byKey[first]) ? null : loadDesign();
    if (first && byKey[first]) layers = [{ key: first, kind: bigEnough(byKey[first].svg) ? 'giant' : 'side', speed: 1, y: 0, speedY: 1 }];
    else if (saved && saved.layers.some(function (L) { return byKey[L.key]; })) {
      /* 2.0.0: your own map from last time comes back (pieces or pictures that are gone are left out) */
      var lost = 0;
      layers = saved.layers.filter(function (L) { if (!byKey[L.key]) lost++; return byKey[L.key]; }).slice(0, MAXL).map(function (L) {
        var th = (L.things || []).filter(function (t) { if (!ST[t.k]) lost++; return ST[t.k]; }).slice(0, MAXT).map(function (t) { return { k: t.k, x: +t.x || 0, y: Math.max(-CAP.sideH, Math.min(CAP.sideH, +t.y || 0)), s: Math.max(20, Math.min(300, +t.s || 100)) }; });
        return { key: L.key, kind: L.kind === 'giant' ? 'giant' : 'side', speed: +L.speed || 0, y: +L.y || 0, speedY: +L.speedY || 0, name: L.name, reps: Math.max(1, Math.min(20, +L.reps || 1)), things: th };
      });
      startNote = 'Your map from last time is back.' + (lost ? ' ' + lost + ' piece' + (lost > 1 ? 's were' : ' was') + ' left out: that picture is not in this project.' : '') + ' "Start over" brings the example back.';
    } else {
      /* 1.2.0 (Claude, 25 Nov, owner: "samples must match what the user made"): when the project already has its own pictures
         (a drawn backdrop, a wide scenery costume) Big map starts with THOSE, back to front, instead of the example city. */
      var mine = [];
      SRC.forEach(function (o) {
        if (o.group === 'Examples' || mine.length >= 4) return;
        var d; try { d = new DOMParser().parseFromString(o.svg, 'image/svg+xml').documentElement; } catch (e) { return; }
        var vb = (d.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number), w = parseFloat(d.getAttribute('width')) || vb[2] || 0, h = parseFloat(d.getAttribute('height')) || vb[3] || 0;
        var shapes = d.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line,text,image').length;
        if (o.group === 'Backdrops' ? shapes >= 2 : (w >= 400 && shapes >= 1)) mine.push({ o: o, w: w, h: h });
      });
      if (mine.length) {
        layers = mine.map(function (m, i) {
          var sp = mine.length === 1 ? 1 : Math.round((0.2 + 0.8 * i / (mine.length - 1)) * 10) / 10, giant = bigEnough(m.o.svg);
          return { key: m.o.key, kind: giant ? 'giant' : 'side', speed: sp, speedY: sp, y: (!giant && m.h && m.h < 300) ? Math.round(-180 + m.h / 2) : 0 };
        });
        startNote = 'Started with your own picture' + (mine.length > 1 ? 's' : '') + ': ' + mine.map(function (m) { return m.o.name; }).join(', ') + '. The example pictures are in each layer\'s picture menu.';
      } else startNote = 'This is the example world. Place pieces on it, or pick your own pictures for the layers.';
    }
    layers.forEach(function (L) { if (!L.things) L.things = []; if (!L.reps) L.reps = 1; });
    var st = { camX: 0, camY: 0, W: saved && +saved.W >= TILE ? +saved.W : 4800, camera: saved ? saved.camera !== false : true, fly: false, follow: saved && saved.follow ? +saved.follow : 0.2, keys: saved ? saved.keys !== false : true,
      armed: null, sel: null, target: -1, jet: saved ? !!saved.jet : false, jx: saved ? +saved.jx || 0 : 0, jy: saved ? +saved.jy || 40 : 40, size: 100 };
    var PE = (window.Engine && Engine.sprites || []).map(function (sp, i) { return { index: i, sp: sp, role: '' }; })
      .filter(function (o) { var sp = o.sp; return sp && !sp.isClone && !sp.stageProxy && !sp.__gwBigmap && !/^(Map: |Camera \(test\)$|Jet$)/.test(sp.name || ''); });
    if (saved && Array.isArray(saved.people)) saved.people.forEach(function (q) { var o = PE.filter(function (x) { return x.sp.name === q.name; })[0]; if (o) { o.role = q.role === 'player' || q.role === 'object' ? q.role : ''; if (q.x != null) { o.x = +q.x; o.y = +q.y; } } });
    if (PE.some(function (o) { return o.role === 'player'; })) st.jet = false;
    var cv = el('canvas', { width: 480, height: 360, tabindex: '0', 'aria-label': 'The map. Drag to look around; with a piece picked, click to place it.' }), g = cv.getContext('2d');
    var camLbl = el('span', { class: 'gwbm-cam' }), warn = el('div', { class: 'gwbm-warn' }), err = el('div', { class: 'gwbm-err', role: 'alert' }), hint = el('div', { class: 'gwbm-hint', 'aria-live': 'polite' });
    var sky = null; try { var E0 = window.Engine, bd = E0 && E0.backdrops && E0.backdrops[E0.activeBackdrop || 0]; if (bd && (bd.svgImage || bd.image)) { sky = new Image(); sky.src = bd.svgImage || bd.image; } } catch (e) {}
    var PC = {};     /* pieces of a layer picture, made once for each picture / kind / length */
    function prep(L) {
      var s = byKey[L.key]; L.name = L.name || (s ? s.name : 'layer');
      var ck = L.key + '|' + L.kind + '|' + (L.kind === 'giant' ? 1 : L.reps || 1);
      if (!PC[ck]) { var o = {}; try { o.pieces = pieces(s.svg, L.kind, { reps: L.reps }); o.err = ''; } catch (e) { o.pieces = null; o.err = e.message; } o.imgs = (o.pieces ? o.pieces.svgs : []).map(imgOf); PC[ck] = o; }
      L.pieces = PC[ck].pieces; L.err = PC[ck].err; L.imgs = PC[ck].imgs;
      var others = 0; layers.forEach(function (o) { if (o !== L && o.pieces) others += o.pieces.n; });
      if (L.pieces && others + L.pieces.n > CAP.all) { L.pieces = null; L.imgs = []; L.err = 'the whole map would have more than ' + CAP.all + ' pieces. Make a layer shorter or use a smaller picture.'; }
    }
    /* a placed piece stays within 1400 px above / below its layer's picture (so no layer can grow without end) */
    function clampY(L, y) { var P = L.pieces; if (!P || P.kind === 'giant') return y; var m = P.h / 2; return Math.max(m - CAP.thingY, Math.min(m + CAP.thingY, y)); }
    layers.forEach(prep);
    function good() { return layers.filter(function (L) { return L.pieces; }).map(function (L) { return { n: L.pieces.cols, speed: +L.speed || 0 }; }); }
    function check() {
      var ok = aligned(st.W, good()); warn.textContent = '';
      if (!ok) { var f = fixWidth(st.W, good()); warn.textContent = 'World width ' + st.W + ' makes some layers jump when the world wraps. ' + (f ? 'Use ' + f + ' (button) or change a speed.' : 'Change a layer speed (use steps of 0.1).'); fixBtn.disabled = !f; fixBtn.dataset.w = f || ''; }
      fixBtn.style.display = ok ? 'none' : '';
    }
    /* ---- where things are: canvas pixels <-> a layer's own pixels (the same sums as the blocks) ---- */
    function near(v, W, c) { return v - Math.round((v - c) / W) * W; }
    function toLayer(L, cx, cy) {
      var P = L.pieces; if (!P) return null;
      if (P.kind === 'giant') { var Wg = P.cols * TILE, Hg = P.rows * CELL_H, sx = mod(st.camX * L.speed, Wg), sy = mod(st.camY * L.speedY, Hg); return { x: mod(cx + sx + 1, Wg), y: mod(cy + Hg - sy - 359, Hg) }; }
      var WL = P.cols * TILE, scroll = mod(st.camX * L.speed, WL), ypos = L.y - st.camY * L.speedY;
      return { x: mod(cx + scroll + 1, WL), y: cy - 180 + ypos + P.h / 2 };
    }
    function toCanvas(L, x, y) {
      var P = L.pieces;
      if (P.kind === 'giant') { var Wg = P.cols * TILE, Hg = P.rows * CELL_H, sx = mod(st.camX * L.speed, Wg), sy = mod(st.camY * L.speedY, Hg); return { x: near(x - sx - 1, Wg, 240), y: near(y - Hg + sy + 359, Hg, 180), W: Wg, H: Hg }; }
      var WL = P.cols * TILE, scroll = mod(st.camX * L.speed, WL), ypos = L.y - st.camY * L.speedY;
      return { x: near(x - scroll - 1, WL, 240), y: 180 - ypos - P.h / 2 + y, W: WL, H: 0 };
    }
    function thingBox(L, t) { var S = ST[t.k]; if (!S || !L.pieces) return null; var sc = (t.s || 100) / 100, c = toCanvas(L, t.x, t.y); return { S: S, x: c.x, y: c.y, w: S.w * sc, h: S.h * sc, W: c.W, H: c.H }; }
    function spriteImg(o) { if (o.img !== undefined) return o.img; var c = o.sp.costumes && o.sp.costumes[o.sp.activeCostume || 0]; o.img = c && c.svg ? imgOf(c.svg) : null; o.iw = 40; o.ih = 40; try { var m = stampMeta(c.svg); if (m) { var k = (o.sp.size || 100) / 100; o.iw = Math.min(160, m.w * k); o.ih = Math.min(160, m.h * k); } } catch (e) {} return o.img; }
    var jetImg = imgOf(JET);
    function people() { var a = PE.filter(function (o) { return o.role; }).map(function (o) { return { o: o, x: o.x != null ? o.x : +o.sp.x || 0, y: o.y != null ? o.y : +o.sp.y || 0, name: o.sp.name, player: o.role === 'player' }; }); if (st.jet) a.push({ jet: true, x: st.jx, y: st.jy, name: 'Jet', player: true }); return a; }
    function personAt(q) { return { x: mod(q.x - st.camX + st.W / 2, st.W) - st.W / 2 + 240, y: 180 - (q.y - st.camY) }; }
    function draw() {
      cur && (cur.raf = requestAnimationFrame(draw));
      if (st.fly) { st.camX = mod(st.camX + 6, st.W); }
      g.clearRect(0, 0, 480, 360);
      if (sky && sky.complete && sky.naturalWidth) g.drawImage(sky, 0, 0, 480, 360); else { var gr = g.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, '#1e3a8a'); gr.addColorStop(1, '#bae6fd'); g.fillStyle = gr; g.fillRect(0, 0, 480, 360); }
      layers.forEach(function (L) {
        if (!L.pieces) return; var P = L.pieces, im, t, x, y;
        if (P.kind === 'giant') {
          var sx = mod(st.camX * L.speed, P.cols * TILE), sy = mod(st.camY * L.speedY, P.rows * CELL_H);
          for (var tx = 0; tx < 2; tx++) for (var ty = 0; ty < 2; ty++) {
            var col = mod(Math.floor(sx / TILE) + tx, P.cols), row = P.rows - 1 - mod(Math.floor(sy / CELL_H) + ty, P.rows);
            x = tx * TILE - mod(sx, TILE); y = ty * CELL_H - mod(sy, CELL_H); im = L.imgs[row * P.cols + col];
            if (im && im.complete && im.naturalWidth) g.drawImage(im, 240 + x - P.pw / 2, 180 - y - P.ph / 2, P.pw, P.ph);
          }
        } else {
          var scroll = mod(st.camX * L.speed, P.cols * TILE), ypos = L.y - st.camY * L.speedY;
          for (t = 0; t < 2; t++) {
            var piece = mod(Math.floor(scroll / TILE) + t, P.cols); x = t * TILE - mod(scroll, TILE); im = L.imgs[piece];
            if (im && im.complete && im.naturalWidth) g.drawImage(im, 240 + x - P.pw / 2, 180 - ypos - P.ph / 2, P.pw, P.ph);
          }
        }
        L.things.forEach(function (th) {      /* the pieces placed on this layer (they become part of its picture) */
          var b = thingBox(L, th); if (!b) return; var im2 = b.S.img || (b.S.img = imgOf(b.S.svg)); if (!im2.complete || !im2.naturalWidth) return;
          [-1, 0, 1].forEach(function (dx) { [-1, 0, 1].forEach(function (dy) { if (dy && !b.H) return; var X0 = b.x + dx * b.W, Y0 = b.y + dy * b.H; if (X0 + b.w / 2 < 0 || X0 - b.w / 2 > 480 || Y0 + b.h / 2 < 0 || Y0 - b.h / 2 > 360) return; g.drawImage(im2, X0 - b.w / 2, Y0 - b.h / 2, b.w, b.h);
            if (st.sel && st.sel.t === th && !dx && !dy) { g.save(); g.setLineDash([5, 4]); g.lineWidth = 2; g.strokeStyle = '#4ade80'; g.strokeRect(X0 - b.w / 2 - 3, Y0 - b.h / 2 - 3, b.w + 6, b.h + 6); g.restore(); } }); });
        });
      });
      people().forEach(function (q) {       /* the player and world sprites, where they start */
        var c = personAt(q); if (c.x < -60 || c.x > 540 || c.y < -60 || c.y > 420) return;
        var im = q.jet ? jetImg : spriteImg(q.o), w = q.jet ? 72 : q.o.iw, h = q.jet ? 34 : q.o.ih;
        if (im && im.complete && im.naturalWidth) g.drawImage(im, c.x - w / 2, c.y - h / 2, w, h);
        else { g.beginPath(); g.arc(c.x, c.y, 7, 0, 7); g.fillStyle = q.player ? '#a78bfa' : '#facc15'; g.fill(); }
        g.font = '600 11px system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = '#0b1020'; var lab = q.name + (q.player ? ' (player)' : '');
        g.strokeText(lab, c.x - g.measureText(lab).width / 2, c.y - h / 2 - 5); g.fillStyle = '#fff'; g.fillText(lab, c.x - g.measureText(lab).width / 2, c.y - h / 2 - 5);
      });
      if (st.armed && hover && ST[st.armed]) { var S = ST[st.armed], im3 = S.img || (S.img = imgOf(S.svg)), k3 = st.size / 100; if (im3.complete && im3.naturalWidth) { g.globalAlpha = 0.55; g.drawImage(im3, hover.x - S.w * k3 / 2, hover.y - S.h * k3 / 2, S.w * k3, S.h * k3); g.globalAlpha = 1; } }
      camLbl.textContent = 'camera  x ' + Math.round(st.camX) + '   y ' + Math.round(st.camY);
    }
    /* ---- undo / redo: every finished change is one step; the map is remembered on this computer ---- */
    var U = [], R = [];
    function design() { return JSON.stringify({ v: 2, W: st.W, camera: st.camera, follow: st.follow, keys: st.keys, jet: st.jet, jx: st.jx, jy: st.jy,
      layers: layers.map(function (L) { return { key: L.key, kind: L.kind, speed: L.speed, speedY: L.speedY, y: L.y, name: L.name, reps: L.reps, things: L.things.map(function (t) { return { k: t.k, x: Math.round(t.x * 10) / 10, y: Math.round(t.y * 10) / 10, s: t.s }; }) }; }),
      people: PE.filter(function (o) { return o.role || o.x != null; }).map(function (o) { return { name: o.sp.name, role: o.role, x: o.x, y: o.y }; }) }); }
    var last = design();
    function remember() { var now = design(); if (now === last) return; U.push(last); if (U.length > 100) U.shift(); R = []; last = now; ubtns(); }
    function setDesign(j) {
      var o = JSON.parse(j); st.W = o.W; st.camera = o.camera; st.follow = o.follow; st.keys = o.keys; st.jet = o.jet; st.jx = o.jx; st.jy = o.jy;
      layers = o.layers.map(function (L) { return { key: L.key, kind: L.kind, speed: L.speed, speedY: L.speedY, y: L.y, name: L.name, reps: L.reps, things: L.things.map(function (t) { return { k: t.k, x: t.x, y: t.y, s: t.s }; }) }; }); layers.forEach(prep);
      PE.forEach(function (q) { q.role = ''; delete q.x; delete q.y; }); o.people.forEach(function (q) { var p = PE.filter(function (x) { return x.sp.name === q.name; })[0]; if (p) { p.role = q.role; if (q.x != null) { p.x = q.x; p.y = q.y; } } });
      st.sel = null; last = j; widthIn.value = st.W; camChk.checked = st.camera; keysChk.checked = st.keys; followSel.value = String(st.follow); rows(); peopleRows(); targets(); selTools(); check(); ubtns();
    }
    function undo() { if (!U.length) return; R.push(design()); setDesign(U.pop()); say('Undone.'); }
    function redo() { if (!R.length) return; U.push(design()); setDesign(R.pop()); say('Redone.'); }
    function ubtns() { undoBtn.disabled = !U.length; redoBtn.disabled = !R.length; }
    function save() { try { var j = design(); if (j.length < 400000) localStorage.setItem(DKEY, j); } catch (e) {} }
    function say(t) { hint.innerHTML = t; }
    /* ---- the canvas: place, pick, drag ---- */
    var drag = null, hover = null;
    function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * 480 / r.width, y: (e.clientY - r.top) * 360 / r.height }; }
    function hitThing(p) {
      for (var li = layers.length - 1; li >= 0; li--) { var L = layers[li]; for (var ti = L.things.length - 1; ti >= 0; ti--) { var b = thingBox(L, L.things[ti]); if (!b) continue;
        for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { if (dy && !b.H) continue; if (Math.abs(p.x - (b.x + dx * b.W)) <= b.w / 2 && Math.abs(p.y - (b.y + dy * b.H)) <= b.h / 2) return { L: L, t: L.things[ti], ox: p.x - (b.x + dx * b.W), oy: p.y - (b.y + dy * b.H) }; } } }
      return null;
    }
    function hitPerson(p) { var a = people(); for (var i = a.length - 1; i >= 0; i--) { var q = a[i], c = personAt(q), w = q.jet ? 72 : (q.o.iw || 40), h = q.jet ? 34 : (q.o.ih || 40); if (Math.abs(p.x - c.x) <= Math.max(12, w / 2) && Math.abs(p.y - c.y) <= Math.max(12, h / 2)) return q; } return null; }
    function targetLayer() { var L = layers[st.target]; return L && L.pieces ? L : null; }
    function place(p) {
      var L = targetLayer(); if (!L) { say('Pick a layer for the pieces first ("Put pieces on").'); return; }
      if (L.things.length >= MAXT) { say('This layer has ' + MAXT + ' pieces - that is the most. Put more on another layer.'); return; }
      var q = toLayer(L, p.x, p.y), t = { k: st.armed, x: q.x, y: clampY(L, q.y), s: st.size }; L.things.push(t); st.sel = { L: L, t: t };
      remember(); selTools(); tut.mark('place'); say('Placed <b>' + ST[st.armed].name.replace(/[<&]/g, '') + '</b> on ' + String(L.name).replace(/[<&]/g, '') + '. Click again for another one. Esc = stop placing.');
    }
    cv.addEventListener('pointerdown', function (e) {
      if (e.button === 2) { disarm(); return; }
      var p = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} cv.focus({ preventScroll: true });
      st.fly = false; flyBtn.innerHTML = '<i class="fa-solid fa-plane" aria-hidden="true"></i><span>Fly</span>';
      if (st.armed) { place(p); return; }
      var q = hitPerson(p);
      if (q) { drag = { mode: 'person', q: q, x: p.x, y: p.y, sx: q.x, sy: q.y }; return; }
      var h = hitThing(p);
      if (h) { st.sel = { L: h.L, t: h.t }; selTools(); drag = { mode: 'thing', h: h, moved: false }; return; }
      if (st.sel) { st.sel = null; selTools(); }
      drag = { mode: 'cam', x: e.clientX, y: e.clientY, cx: st.camX, cy: st.camY, moved: false };
    });
    cv.addEventListener('pointermove', function (e) {
      var p = pt(e); hover = p;
      if (!drag) { cv.style.cursor = st.armed ? 'copy' : (hitThing(p) || hitPerson(p)) ? 'move' : 'grab'; return; }
      if (drag.mode === 'cam') { st.camX = mod(drag.cx - (e.clientX - drag.x) * 2, st.W); st.camY = Math.max(0, drag.cy + (e.clientY - drag.y) * 2); drag.moved = true; return; }
      if (drag.mode === 'thing') { var L = drag.h.L, q = toLayer(L, p.x - drag.h.ox, p.y - drag.h.oy); drag.h.t.x = q.x; drag.h.t.y = clampY(L, q.y); drag.moved = true; return; }
      if (drag.mode === 'person') { var q2 = drag.q, nx = Math.round(drag.sx + (p.x - drag.x)), ny = Math.round(drag.sy - (p.y - drag.y)); if (q2.jet) { st.jx = nx; st.jy = ny; } else { q2.o.x = nx; q2.o.y = ny; } drag.moved = true; }
    });
    function endDrag() {
      if (!drag) return; var d = drag; drag = null;
      if (d.mode === 'cam' && d.moved) tut.mark('look');
      if (d.mode === 'thing' && d.moved) { remember(); tut.mark('move'); }
      if (d.mode === 'person' && d.moved) { remember(); say('<b>' + String(d.q.name).replace(/[<&]/g, '') + '</b> starts here now.'); }
    }
    cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('pointerleave', function () { hover = null; });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* ---- the palette of pieces ---- */
    var pal = el('div', { class: 'gwbm-pal', role: 'listbox', 'aria-label': 'Pieces to place' });
    function palette() {
      pal.innerHTML = ''; var grp = '';
      stamps.forEach(function (S) {
        if (S.group !== grp) { grp = S.group; pal.appendChild(el('span', { class: 'gwbm-palh', text: grp })); }
        var b = el('button', { type: 'button', class: 'gwbm-st', role: 'option', title: 'Place "' + S.name + '": click it, then click on the map (again and again). Esc = stop.', 'aria-label': S.name, 'aria-selected': String(st.armed === S.key) });
        var im = S.img || (S.img = imgOf(S.svg)); var ci = im.cloneNode(); ci.alt = ''; b.appendChild(ci); b.appendChild(el('span', { text: S.name }));
        b.addEventListener('click', function () { if (st.armed === S.key) return disarm(); st.armed = S.key; st.sel = null; selTools(); palette(); say('Click on the map to place <b>' + S.name.replace(/[<&]/g, '') + '</b>. Esc or the right mouse button = stop placing.'); cv.focus({ preventScroll: true }); });
        pal.appendChild(b);
      });
    }
    function disarm() { if (!st.armed) return; st.armed = null; palette(); say('Stopped placing. Drag a piece to move it.'); }
    var targetSel = el('select', { 'aria-label': 'Put pieces on', title: 'The layer your pieces go on. They become part of that layer\'s picture and move with it.' });
    function targets() {
      targetSel.innerHTML = '';
      if (st.target < 0 || st.target >= layers.length || !layers[st.target].pieces) { st.target = -1; for (var i = layers.length - 1; i >= 0; i--) if (layers[i].pieces && layers[i].kind === 'side') { st.target = i; break; } if (st.target < 0) for (var j = layers.length - 1; j >= 0; j--) if (layers[j].pieces) { st.target = j; break; } }
      layers.forEach(function (L, i) { var o = el('option', { value: i, text: (i + 1) + '  ' + L.name }); if (!L.pieces) o.disabled = true; if (i === st.target) o.selected = true; targetSel.appendChild(o); });
    }
    targetSel.addEventListener('change', function () { st.target = +targetSel.value; });
    var sizeIn = el('input', { type: 'range', min: 20, max: 300, step: 5, value: 100, 'aria-label': 'Size of the piece', title: 'Size of the picked piece (or of the next pieces you place)' }), sizeLbl = el('span', { class: 'gwbm-cam', text: '100%' });
    sizeIn.addEventListener('input', function () { var v = +sizeIn.value; sizeLbl.textContent = v + '%'; if (st.sel) st.sel.t.s = v; else st.size = v; });
    sizeIn.addEventListener('change', function () { if (st.sel) remember(); });
    var copyBtn = btn('Copy', 'fa-clone', 'Make a copy of the picked piece next to it (Ctrl+D)', 'small'), delBtn = btn('Remove', 'fa-trash', 'Remove the picked piece (Delete)', 'small');
    function copyThing() { if (!st.sel) return; var L = st.sel.L; if (L.things.length >= MAXT) return say('This layer is full (' + MAXT + ' pieces).'); var t = st.sel.t, n = { k: t.k, x: t.x + 40, y: t.y, s: t.s }; L.things.push(n); st.sel = { L: L, t: n }; remember(); selTools(); tut.mark('move'); say('Copied. Drag the copy where you want it.'); }
    function delThing() { if (!st.sel) return; var L = st.sel.L, i = L.things.indexOf(st.sel.t); if (i >= 0) L.things.splice(i, 1); st.sel = null; remember(); selTools(); rows(); say('Removed. Undo (Ctrl+Z) brings it back.'); }
    copyBtn.addEventListener('click', copyThing); delBtn.addEventListener('click', delThing);
    var selBox = el('div', { class: 'gwbm-row gwbm-selrow' });
    function selTools() { var on = !!st.sel; copyBtn.disabled = delBtn.disabled = !on; sizeIn.value = on ? st.sel.t.s : st.size; sizeLbl.textContent = sizeIn.value + '%'; selBox.firstChild && (selBox.firstChild.textContent = on ? 'Picked: ' + ((ST[st.sel.t.k] || {}).name || 'piece') : 'Size of new pieces'); }
    selBox.appendChild(el('span', { class: 'gwbm-who', text: 'Size of new pieces' })); selBox.appendChild(sizeIn); selBox.appendChild(sizeLbl); selBox.appendChild(copyBtn); selBox.appendChild(delBtn);
    /* ---- layers ---- */
    var list = el('div', { class: 'gwbm-layers' });
    function srcSelect(L) {
      var s = el('select', { 'aria-label': 'Picture', title: 'The picture of this layer' }), groups = {};
      SRC.forEach(function (o) { if (!groups[o.group]) { groups[o.group] = el('optgroup', { label: o.group }); s.appendChild(groups[o.group]); } var op = el('option', { value: o.key, text: o.label }); if (o.key === L.key) op.selected = true; groups[o.group].appendChild(op); });
      s.addEventListener('change', function () { L.key = s.value; L.name = byKey[s.value].name; prep(L); remember(); rows(); targets(); check(); });
      return s;
    }
    function kindSelect(L) {
      var s = el('select', { 'aria-label': 'Layer type', title: 'Side layer: repeats left and right (sky, hills, city). Giant map: a big picture that scrolls in X and Y, cut into 480 x 360 pieces.' },
        [el('option', { value: 'side', text: 'Side layer' }), el('option', { value: 'giant', text: 'Giant map (X and Y)' })]);
      s.value = L.kind || 'side';
      s.addEventListener('change', function () { L.kind = s.value; prep(L); remember(); rows(); targets(); check(); });
      return s;
    }
    function numIn(L, key, label, step, min, max, title, after) {
      var i = el('input', { type: 'number', step: step, value: L[key], title: title, 'aria-label': label + ' of ' + L.name });
      if (min != null) i.min = min; if (max != null) i.max = max;
      i.addEventListener('change', function () { var v = +i.value; if (isNaN(v)) v = 0; if (min != null) v = Math.max(min, v); if (max != null) v = Math.min(max, v); L[key] = v; i.value = v; if (after) after(); remember(); check(); if (key === 'speed' || key === 'speedY') tut.mark('speed'); });
      return el('label', { title: title }, [document.createTextNode(label), i]);
    }
    function rows() {
      list.innerHTML = '';
      layers.forEach(function (L, i) {
        var name = el('input', { type: 'text', value: L.name, 'aria-label': 'Layer name', maxlength: 40 }); name.addEventListener('change', function () { L.name = name.value.trim() || 'layer'; remember(); targets(); });
        var up = btn('', 'fa-arrow-up', 'Move this layer back (it gets drawn earlier)', 'small icon'), dn = btn('', 'fa-arrow-down', 'Move this layer to the front', 'small icon'), rm = btn('', 'fa-trash', 'Remove this layer (and its pieces)', 'small icon');
        up.setAttribute('aria-label', 'Move ' + L.name + ' back'); dn.setAttribute('aria-label', 'Move ' + L.name + ' to the front'); rm.setAttribute('aria-label', 'Remove ' + L.name);
        up.disabled = i === 0; dn.disabled = i === layers.length - 1; rm.disabled = layers.length < 2;
        up.addEventListener('click', function () { var t = layers[st.target]; layers.splice(i - 1, 0, layers.splice(i, 1)[0]); st.target = layers.indexOf(t); remember(); rows(); targets(); });
        dn.addEventListener('click', function () { var t = layers[st.target]; layers.splice(i + 1, 0, layers.splice(i, 1)[0]); st.target = layers.indexOf(t); remember(); rows(); targets(); });
        rm.addEventListener('click', function () { var t = layers[st.target]; layers.splice(i, 1); if (st.sel && st.sel.L === L) st.sel = null; st.target = layers.indexOf(t); remember(); rows(); targets(); selTools(); check(); });
        var P = L.pieces, info = !P ? ('Can\'t use this picture: ' + L.err) : P.kind === 'giant'
          ? (P.cols + ' x ' + P.rows + ' pieces of 480 x 360' + (P.exact ? '' : ' - tip: a picture that is a multiple of 480 x 360 repeats with no empty strip'))
          : (P.cols + (P.cols === 1 ? ' piece' : ' pieces') + ' of 480 x ' + Math.round(P.h) + (Math.abs(P.scale - 1) > 0.01 ? ' (picture scaled to ' + Math.round(P.scale * 100) + '%)' : ''));
        if (L.things.length) info += ' - ' + L.things.length + ' placed piece' + (L.things.length > 1 ? 's' : '');
        list.appendChild(el('div', { class: 'gwbm-layer' }, [
          el('div', { class: 'top' }, [el('b', { text: String(i + 1) }), name, up, dn, rm]),
          el('div', { class: 'nums' }, [srcSelect(L), kindSelect(L)]),
          el('div', { class: 'nums' }, [numIn(L, 'speed', 'Speed ', 0.1, 0, 2, 'How fast this layer follows the camera left/right: 1 = with the world, 0.2 = far away, 0 = never moves'),
            numIn(L, 'speedY', 'Up/down ', 0.05, 0, 2, 'How fast it follows the camera up and down'), L.kind === 'giant' ? null : numIn(L, 'y', 'Height ', 5, null, null, 'Where the middle of the picture sits (stage y) when the camera is at y 0'),
            L.kind === 'giant' ? null : numIn(L, 'reps', 'Length ', 1, 1, 20, 'How many times the picture repeats to make this layer longer - room for more of your own pieces', function () { prep(L); rows(); })]),
          el('div', { class: 'info', text: info })]));
      });
      addLayerSel.disabled = layers.length >= MAXL;
    }
    var widthIn = el('input', { type: 'number', step: 480, min: 480, max: 96000, value: st.W, 'aria-label': 'World width', title: 'How wide the whole world is before it repeats (pixels)' });
    widthIn.addEventListener('change', function () { st.W = Math.max(TILE, Math.min(96000, Math.round(+widthIn.value || TILE))); widthIn.value = st.W; remember(); check(); });
    var fixBtn = btn('Fix width', '', 'Use a world width where every layer lines up again when the world repeats', 'small'); fixBtn.addEventListener('click', function () { var f = +fixBtn.dataset.w; if (f) { st.W = f; widthIn.value = f; remember(); check(); } });
    var camChk = el('input', { type: 'checkbox', id: 'gwbmCam' }); camChk.checked = st.camera; camChk.addEventListener('change', function () { st.camera = camChk.checked; remember(); });
    var addLayerSel = el('select', { 'aria-label': 'Add a layer', title: 'Add another layer (8 at most)' }, [el('option', { value: '', text: 'Add a layer...' })].concat(SRC.map(function (o) { return el('option', { value: o.key, text: o.label }); })));
    addLayerSel.addEventListener('change', function () { if (!addLayerSel.value || layers.length >= MAXL) { addLayerSel.value = ''; return; } var gi = bigEnough(byKey[addLayerSel.value].svg), L = { key: addLayerSel.value, kind: gi ? 'giant' : 'side', speed: gi ? 1 : 0.5, y: 0, speedY: gi ? 1 : 0.5, reps: 1, things: [] }; prep(L); layers.push(L); addLayerSel.value = ''; remember(); rows(); targets(); check(); });
    var flyBtn = btn('Fly', 'fa-plane', 'Let the camera fly along the world (it repeats)'); flyBtn.addEventListener('click', function () { st.fly = !st.fly; flyBtn.innerHTML = st.fly ? '<i class="fa-solid fa-stop" aria-hidden="true"></i><span>Stop</span>' : '<i class="fa-solid fa-plane" aria-hidden="true"></i><span>Fly</span>'; if (st.fly) tut.mark('fly'); });
    var resetBtn = btn('Camera to 0', 'fa-crosshairs', 'Put the camera back at the start (x 0, y 0)'); resetBtn.addEventListener('click', function () { st.camX = 0; st.camY = 0; });
    /* ---- sprites on the map: the player (the camera follows it) and world objects (enemies, coins...) ---- */
    var peopleBox = el('div', { class: 'gwbm-people' });
    var followSel = el('select', { 'aria-label': 'Camera follow', title: 'How the camera follows the player' }, [['1', 'Camera: locked on the player'], ['0.2', 'Camera: smooth'], ['0.08', 'Camera: very smooth']].map(function (o) { var op = el('option', { value: o[0], text: o[1] }); if (+o[0] === st.follow) op.selected = true; return op; }));
    followSel.addEventListener('change', function () { st.follow = +followSel.value; remember(); });
    var keysChk = el('input', { type: 'checkbox', id: 'gwbmKeys' }); keysChk.checked = st.keys; keysChk.addEventListener('change', function () { st.keys = keysChk.checked; remember(); });
    function hasPlayer() { return st.jet || PE.some(function (o) { return o.role === 'player'; }); }
    function peopleRows() {
      peopleBox.innerHTML = '';
      PE.forEach(function (o) {
        var sel = el('select', { 'aria-label': o.sp.name + ' on the map' }, [['', 'Not on the map'], ['player', 'Player (camera follows)'], ['object', 'World object']].map(function (x) { var op = el('option', { value: x[0], text: x[1] }); if (x[0] === o.role) op.selected = true; return op; }));
        sel.addEventListener('change', function () { if (sel.value === 'player') { PE.forEach(function (q) { if (q.role === 'player') q.role = ''; }); st.jet = false; } o.role = sel.value; remember(); peopleRows(); if (sel.value === 'player') tut.mark('player'); });
        peopleBox.appendChild(el('div', { class: 'gwbm-row' }, [el('span', { class: 'gwbm-who', text: o.sp.name, title: o.sp.name }), sel]));
      });
      var jetChk = el('input', { type: 'checkbox', id: 'gwbmJet' }); jetChk.checked = st.jet;
      jetChk.addEventListener('change', function () { st.jet = jetChk.checked; if (st.jet) { PE.forEach(function (q) { if (q.role === 'player') q.role = ''; }); st.jx = Math.round(st.camX); st.jy = Math.round(st.camY + 40); } remember(); peopleRows(); if (st.jet) { tut.mark('player'); say('The example <b>Jet</b> is your player: drag it on the map to set where it starts.'); } });
      peopleBox.appendChild(el('div', { class: 'gwbm-row' }, [jetChk, el('label', { for: 'gwbmJet', text: 'Add the example jet as the player (arrow keys fly it)' })]));
      if (!PE.length) peopleBox.appendChild(el('div', { class: 'info', text: 'No sprites of your own yet: use the example jet, or add your player first and open Big map again.' }));
      var pl = hasPlayer();
      followSel.disabled = keysChk.disabled = !pl;
      camChk.disabled = pl; if (pl) { camChk.checked = false; st.camera = false; } else camChk.checked = st.camera;
      codeBtn.disabled = !PE.some(function (o) { return o.role; });
    }
    function chosen() {
      var a = PE.filter(function (o) { return o.role; }).map(function (o) { return { index: (window.Engine.sprites || []).indexOf(o.sp), role: o.role, follow: st.follow, keys: st.keys, x: o.x, y: o.y }; }).filter(function (o) { return o.index >= 0; });
      if (st.jet) a.push({ jet: true, role: 'player', x: st.jx, y: st.jy, follow: st.follow, keys: st.keys });
      return a;
    }
    var addBtn = btn('Add to project', 'fa-plus', 'Add the map to your project: one sprite per layer with its code, plus the code for the sprites you put on the map', 'go'), closeBtn = btn('Close', 'fa-xmark', 'Close (Esc). Your map is remembered for next time.', 'small');
    var codeBtn = btn('Add sprite code only', '', 'Only add the map code to the chosen sprites (for a map you added before)', 'small');
    var undoBtn = btn('Undo', 'fa-rotate-left', 'Undo (Ctrl+Z)', 'small'), redoBtn = btn('Redo', 'fa-rotate-right', 'Redo (Ctrl+Y)', 'small'), overBtn = btn('Start over', 'fa-arrows-rotate', 'Back to the example world (Undo brings your map back)', 'small');
    undoBtn.addEventListener('click', undo); redoBtn.addEventListener('click', redo); closeBtn.addEventListener('click', close);
    overBtn.addEventListener('click', function () { layers = EXL.map(function (L) { return { key: L.key, kind: L.kind, speed: L.speed, y: L.y, speedY: L.speedY, reps: 1, things: [] }; }); layers.forEach(prep); st.sel = null; st.target = -1; st.W = 4800; widthIn.value = 4800; remember(); rows(); targets(); selTools(); check(); say('Back to the example world. <b>Undo</b> brings your map back.'); });
    /* deleting the old map sprites moves the selection: the sprite you were on is picked again (like clicking it) */
    function reselect(sp) { try { if (!sp || sp.stageProxy || Engine.sprites.indexOf(sp) < 0 || Engine.sprites[Engine.activeSpriteIndex] === sp) return; var tile = [].slice.call(document.querySelectorAll('#spritesGrid > div:not(.gwc-folder)')).filter(function (d) { return (d.dataset.gwcFull || d.textContent.trim()) === sp.name; })[0]; if (tile) tile.click(); } catch (e) {} }
    function oldMap() { return (window.Engine && Engine.sprites || []).filter(function (sp) { return sp && !sp.isClone && (sp.__gwBigmap || /^Map: /.test(sp.name || '') || sp.name === 'Camera (test)'); }); }
    function run(use) {
      var who = chosen(); err.textContent = '';
      if (use && !use.length) { err.textContent = 'Add at least one layer with a picture.'; return; }
      var made;
      try {     /* the layers with their pieces baked in; 25 MB at most */
        made = (use || []).map(function (L) { return { name: L.name, speed: +L.speed || 0, y: +L.y || 0, speedY: +L.speedY || 0, pieces: L.things.length ? pieces(byKey[L.key].svg, L.kind, { reps: L.reps, things: L.things, stamps: ST }) : L.pieces }; });
        var size = 0; made.forEach(function (m) { m.pieces.svgs.forEach(function (x) { size += x.length; }); });
        if (size > 25e6) throw new Error('this map is too big (' + Math.round(size / 1e6) + ' MB, 25 MB at most). Use fewer or smaller pieces, or shorter layers.');
      } catch (e) { err.textContent = 'Could not make the map: ' + (e && e.message || e); return; }
      var old = use ? oldMap() : [], was = window.Engine && Engine.sprites[Engine.activeSpriteIndex];
      var ask = old.length && window.GW_CONFIRM ? Promise.resolve(window.GW_CONFIRM('Replace the old map?', 'This project already has a map from Big map (' + old.map(function (s) { return s.name; }).slice(0, 4).join(', ') + (old.length > 4 ? '...' : '') + '). Replace it with this one? Your own sprites keep their code.', 'Replace it', 'Keep both')) : Promise.resolve(false);
      addBtn.disabled = codeBtn.disabled = true;
      ask.then(function (replace) {
        if (replace) { var T = window.GW_SPRITE_TILES; old.slice().reverse().forEach(function (sp) { var i = Engine.sprites.indexOf(sp); if (i >= 0 && T && T.del) try { T.del(i); } catch (e) {} }); who = chosen(); }
        return add(made, st.W, use ? st.camera && !hasPlayer() : false, who);
      }).then(function (r) {
        tut.mark('add'); save(); close(); reselect(was);
        var n = who.length - (r.skipped || []).length, bits = []; if (use) bits.push(use.length + ' map layer' + (use.length > 1 ? 's' : '')); if (n > 0) bits.push('map code on ' + n + ' sprite' + (n > 1 ? 's' : ''));
        if (use && st.camera && !hasPlayer()) bits.push('a test camera (arrow keys)');
        var cam = hasPlayer() && (window.Engine.sprites || []).some(function (x) { return x.name === 'Camera (test)' && !x.isClone; });
        toast('Added ' + bits.join(', ') + '.' + (r.skipped && r.skipped.length ? ' Already on the map: ' + r.skipped.join(', ') + '.' : '') + (cam ? ' Delete the "Camera (test)" sprite: the player moves the camera now.' : '') + ' Press the green flag to try it.');
      }, function (e) { addBtn.disabled = false; codeBtn.disabled = !PE.some(function (o) { return o.role; }); err.textContent = 'Could not add the map: ' + (e && e.message || e); });
    }
    addBtn.addEventListener('click', function () { run(layers.filter(function (L) { return L.pieces; })); });
    codeBtn.addEventListener('click', function () { run(null); });
    /* ---- the "Try this" tutorial: 7 small steps, each one ticks itself off when you do it ---- */
    var tutBox = el('div', { class: 'gwbm-tut', role: 'region', 'aria-label': 'Tutorial', 'aria-live': 'polite' });
    var TUT = [['look', 'Drag the map with the mouse to look around. The back layers move slower than the front ones: that is <b>parallax</b>.', function () { return cv; }],
      ['fly', 'Press <b>Fly</b>. The camera flies along the world - and the world repeats: keep flying and you come back to the start.', function () { return flyBtn; }],
      ['place', 'Pick a piece below (like the <b>Tree</b>), then click on the map to put it there. Click again for more!', function () { return pal; }],
      ['move', 'Drag a piece to move it. <b>Delete</b> removes it, <b>Ctrl+D</b> makes a copy, the slider makes it bigger.', function () { return cv; }],
      ['speed', 'Change the <b>Speed</b> of a layer: 1 = moves with the world, 0.2 = far away, 0 = stands still. Try the clouds!', function () { return list; }],
      ['player', 'Pick your <b>player</b>: one of your sprites, or the example jet. The camera follows it. Drag it on the map to set where it starts.', function () { return peopleBox; }],
      ['add', 'Press <b>Add to project</b>, then the green flag. Fly with the arrow keys!', function () { return addBtn; }]];
    var tut = { on: false, i: 0, done: {},
      mark: function (id) { tut.done[id] = true; if (tut.on && TUT[tut.i] && TUT[tut.i][0] === id) { tut.i++; while (tut.i < TUT.length && tut.done[TUT[tut.i][0]]) tut.i++; tut.show(true); } },
      start: function () { tut.on = true; tut.i = 0; tut.done = {}; tut.show(); },
      stop: function () { tut.on = false; tutBox.hidden = true; glow(null); try { localStorage.setItem(TKEY, 'done'); } catch (e) {} },
      show: function (nice) {
        tutBox.hidden = !tut.on; if (!tut.on) return;
        if (tut.i >= TUT.length) { tutBox.innerHTML = ''; tutBox.appendChild(el('div', { class: 'hd' }, [ic('fa-graduation-cap'), el('b', { text: 'You made a big map!' }), closeT()])); tutBox.appendChild(el('p', { html: 'Open Big map again any time to change it: your map is remembered. The <b>Tutorial</b> button shows these steps again.' })); glow(null); try { localStorage.setItem(TKEY, 'done'); } catch (e) {} return; }
        var s = TUT[tut.i], back = btn('Back', '', 'The step before', 'small'), next = btn(tut.i === TUT.length - 1 ? 'Finish' : 'Skip', '', 'Go on without doing this step', 'small');
        back.disabled = tut.i === 0; back.addEventListener('click', function () { tut.i = Math.max(0, tut.i - 1); tut.show(); }); next.addEventListener('click', function () { tut.i++; tut.show(); });
        tutBox.innerHTML = '';
        tutBox.appendChild(el('div', { class: 'hd' }, [ic('fa-graduation-cap'), el('b', { text: 'Try this' }), el('span', { class: 'n', text: 'Step ' + (tut.i + 1) + ' of ' + TUT.length }), closeT()]));
        tutBox.appendChild(el('p', { html: (nice ? '<span class="ok"><i class="fa-solid fa-check" aria-hidden="true"></i> Nice! </span>' : '') + s[1] }));
        tutBox.appendChild(el('div', { class: 'dots' }, TUT.map(function (x, k) { return el('i', { class: k < tut.i ? 'd' : k === tut.i ? 'c' : '' }); }).concat([el('span', { class: 'sp' }), back, next])));
        glow(s[2]());
      } };
    function closeT() { var x = el('button', { type: 'button', class: 'x', title: 'Close the tutorial (the Tutorial button brings it back)', 'aria-label': 'Close the tutorial' }, [ic('fa-xmark')]); x.addEventListener('click', function () { tut.stop(); }); return x; }
    /* the step's control glows and scrolls into view (the "Try this" card stays at the top of the panel) */
    var glowing = null; function glow(e) { if (glowing) glowing.classList.remove('gwbm-glow'); glowing = e; if (e) { e.classList.add('gwbm-glow'); try { e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (x) {} } }
    var tutBtn = btn('Tutorial', 'fa-graduation-cap', 'Show the "Try this" steps (a short tutorial)', 'small'); tutBtn.addEventListener('click', function () { tut.start(); });
    /* ---- the window ---- */
    var box = el('div', { class: 'gwbm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Big map' }, [
      el('div', { class: 'gwbm-hd' }, [el('b', { class: 'bdg', text: 'MAP' }), el('span', { text: 'Big map' }), el('span', { class: 'nm', text: 'make a big world that scrolls' }), el('span', { class: 'gw-prev-tag', text: 'Preview', title: 'Big map is new: it still gets better' }), el('span', { class: 'sp' }), tutBtn, closeX()]),
      el('div', { class: 'gwbm-main' }, [
        el('div', { class: 'gwbm-view' }, [cv, el('div', { class: 'gwbm-row' }, [flyBtn, resetBtn, camLbl]), hint,
          el('div', { class: 'gwbm-sec' }, [document.createTextNode('Place things '), el('small', { text: 'pick a piece, then click on the map' })]), pal,
          el('div', { class: 'gwbm-row' }, [el('label', { text: 'Put pieces on' }), targetSel]), selBox]),
        el('div', { class: 'gwbm-side' }, [tutBox,
          startNote ? el('div', { class: 'gwbm-hint', id: 'gwbmStartNote', text: startNote }) : null,
          el('div', { class: 'gwbm-sec', text: 'World' }),
          el('div', { class: 'gwbm-row' }, [el('label', { text: 'World width' }), widthIn, fixBtn]), warn,
          el('div', { class: 'gwbm-row' }, [camChk, el('label', { for: 'gwbmCam', text: 'Add a test camera (arrow keys)' })]),
          el('div', { class: 'gwbm-sec', text: 'Layers (back to front)' }), list, addLayerSel,
          el('div', { class: 'gwbm-sec', text: 'Sprites on the map' }), peopleBox,
          el('div', { class: 'gwbm-row' }, [followSel]), el('div', { class: 'gwbm-row' }, [keysChk, el('label', { for: 'gwbmKeys', text: 'Arrow keys move the player (try-out)' })]),
          el('div', { class: 'gwbm-hint', text: 'Adds one sprite per layer ("Map: ...") with its code, plus the variables cam x, cam y and world width. Sprites you put on the map get world x / world y and code that draws them in the right place; the player moves the camera. Everything is plain Scratch blocks.' })])]),
      el('div', { class: 'gwbm-ft' }, [undoBtn, redoBtn, overBtn, el('span', { class: 'sp' }), err, codeBtn, addBtn, closeBtn])
    ]);
    function closeX() { var x = el('button', { type: 'button', class: 'x', title: 'Close (Esc)', 'aria-label': 'Close' }, [ic('fa-xmark')]); x.addEventListener('click', close); return x; }
    var back = el('div', { class: 'gwbm-back' }, [box]);
    back.addEventListener('pointerdown', function (e) { if (e.target === back) close(); });
    var onKey = function (e) {          /* called by guardKeys for every key while the window is open */
      if (e.type !== 'keydown') return;
      var t = e.target, typing = /^(INPUT|SELECT|TEXTAREA)$/.test((t && t.tagName) || '') && t.type !== 'range' && t.type !== 'checkbox', k = String(e.key).toLowerCase();
      if (e.key === 'Escape') { e.preventDefault(); if (st.armed) disarm(); else if (st.sel) { st.sel = null; selTools(); } else close(); return; }
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if ((e.ctrlKey || e.metaKey) && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); copyThing(); return; }
      if ((k === 'delete' || k === 'backspace') && st.sel) { e.preventDefault(); delThing(); return; }
      var d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
      if (d && st.sel && t === cv) { e.preventDefault(); var m = e.shiftKey ? 10 : 2; st.sel.t.x += d[0] * m; st.sel.t.y = clampY(st.sel.L, st.sel.t.y + d[1] * m); remember(); return; }
      if (d && t === cv) { e.preventDefault(); st.camX = mod(st.camX + d[0] * 24, st.W); st.camY = Math.max(0, st.camY - d[1] * 24); tut.mark('look'); }
    };
    document.body.appendChild(back);
    cur = { back: back, onKey: onKey, raf: 0, urls: urls, save: save, state: st, layers: function () { return layers; }, tut: tut, undo: undo, redo: redo, place: function (key, x, y) { st.armed = key; place({ x: x, y: y }); st.armed = null; palette(); } };
    palette(); rows(); targets(); peopleRows(); selTools(); check(); draw(); ubtns();
    say('Drag the map to look around. Pick a piece below and click the map to place it.');
    var tdone = false; try { tdone = localStorage.getItem(TKEY) === 'done'; } catch (e) {}
    if (!tdone) tut.start(); else tutBox.hidden = true;
    return true;
  }

  /* right-click a costume or backdrop: "Big map (parallax)..." starts the tool with that picture as the first layer */
  var last = null;
  document.addEventListener('contextmenu', function (e) {
    var it = e.target && e.target.closest && e.target.closest('#costumesSidebar .gw7-cos-item'); last = null; if (!it) return;
    var E = window.Engine || {}, i = +it.dataset.index, s = E.sprites && E.sprites[E.activeSpriteIndex];
    var stageOn = false; try { stageOn = !!(window.GW_STAGE_SELECT && GW_STAGE_SELECT.isStage()); } catch (x) {}
    if (stageOn && E.backdrops && E.backdrops[i] && E.backdrops[i].svg) last = 'bd:' + i;
    else if (s && s.costumes && s.costumes[i] && s.costumes[i].svg) last = 'sp:' + E.activeSpriteIndex + ':' + i;
  }, true);
  function addMenuItem(menu) {     /* 9 Dec: for everyone, marked Preview */
    if (!last || menu.querySelector('[data-gwbm]')) return;
    var key = last, b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'menuitem'); b.setAttribute('data-gwbm', '1'); b.textContent = 'Big map (Preview)…';
    b.addEventListener('click', function (ev) { ev.stopPropagation(); try { menu.remove(); } catch (x) {} open(key); });
    var del = menu.querySelector('.gw37-danger'); menu.insertBefore(b, del || null);
  }
  function watch() { new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.id === 'gw37Menu') addMenuItem(n); }); }); }).observe(document.body, { childList: true }); }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);

  /* a button in the costume editor's top row. 9 Dec (owner): for everyone, with a small "Preview" tag (it was Developer mode only) */
  function entry() {
    var row = by('gwCostumeModeV15'); if (!row) return false;
    var b = by('gwbmBtn');
    if (!b) {
      ensureCss();
      b = document.createElement('button'); b.type = 'button'; b.id = 'gwbmBtn'; b.className = 'gw-costume-mode gw18-entry';
      b.title = 'Big map (Preview): build a big scrolling world - layers, your own pieces, a player - with the code in plain Scratch blocks';
      b.innerHTML = '<i class="fa-solid fa-map" aria-hidden="true"></i> Big map <span class="gw-prev-tag" aria-label="Preview">Preview</span>';
      b.addEventListener('click', function () { open(); });
      row.appendChild(b);
    }
    b.style.display = '';
    return true;
  }
  (function boot(n) { if (!entry() && n < 120) setTimeout(function () { boot(n + 1); }, 500); })(0);

  window.GW_BIGMAP = { version: '2.0.0', caps: CAP, open: open, close: close, pieces: pieces, layerScripts: layerScripts, worldScripts: worldScripts, stageScripts: stageScripts, add: add, examples: EXAMPLES, stamps: STAMPS, jet: JET, _aligned: aligned, _fixWidth: fixWidth, _hasMapDraw: hasMapDraw, _stampMeta: stampMeta, _cur: function () { return cur; } };
  window.GW_SB3_BLOCKS = { Blocks: Blocks, nid: nid, hex: hex };   /* shared with SVG 360 (turn code) */
})();
