import { Game } from "./state.js";
import { initHub } from "./hub.js";
import {
  reduced, initSky, initFleet, initDemo, initExperience, initSkills, initCounters,
  initActions, initSpy, initDialogs, initSettings, initGameEvents, initRouting, dockedAt,
} from "./ui.js";

function boot() {
  initSky();
  initSettings();
  const fleet = initFleet();
  const demo = initDemo();
  initExperience();
  initSkills();
  initCounters();
  initActions();
  initSpy();
  initDialogs({ fleet, demo });

  const hubRef = { current: null };
  initGameEvents(hubRef);
  initRouting(fleet);

  hubRef.current = initHub({ reduced, onDock: body => dockedAt(body, fleet) });

  // Re-evaluate achievements once everything is wired (covers progress saved by an earlier visit).
  Game.recheck();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
