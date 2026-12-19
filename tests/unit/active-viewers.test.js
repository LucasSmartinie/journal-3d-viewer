import { describe, expect, it, vi } from "vitest";
import { ACTIVE_VIEWER_LIMIT, createActiveViewers } from "../../src/core/active-viewers.js";

/*
 * Active viewers control (ticket 14, spec "Controle de active viewers"). Pure module: no Foundry,
 * no WebGL, no timers. Runs in the node environment, so any Foundry global would throw here.
 *
 * Interface expected from src/core/active-viewers.js:
 *
 *   ACTIVE_VIEWER_LIMIT = 7
 *   createActiveViewers({ limit = ACTIVE_VIEWER_LIMIT } = {}) -> pool
 *     pool.limit          number
 *     pool.activeCount    number of handles in state "active"
 *     pool.register(key, callbacks) -> handle
 *       key: the page (e.g. page uuid); local camera snapshots are kept per key, in memory only.
 *       callbacks:
 *         onActivate(camera)   create the viewer; camera = snapshot saved for this key, or null
 *         onDeactivate()       dispose the viewer (frees WebGL); returns its local camera snapshot or null
 *         onBlock()            show "Muitos modelos 3D abertos" with "Carregar aqui"
 *         isConnected()        optional; false = the page vanished without a callback (permission, search)
 *     handle.state        "inactive" | "active" | "blocked" | "released"
 *     handle.show()       the page entered the visible area: ask for a slot
 *     handle.hide()       the page left the visible area (keeps its slot until another viewer needs it)
 *     handle.loadHere()   "Carregar aqui": take a slot even if all active viewers are visible
 *     handle.release()    sheet closed / page hidden / viewer disposed: free the slot, never activate again
 *
 * Policy (ticket 14 / wayfinder 07): at most 7 active viewers per client across all journals. When one
 * more needs a slot, the active viewer that has been off screen the longest is turned off. If every
 * active viewer is visible, the request is refused (blocked) until "Carregar aqui", which turns off the
 * oldest active one. A turned-off viewer turns on again when it is visible, on the same local camera.
 */

const cam = (n) => ({ position: { x: n, y: n, z: n }, target: { x: 0, y: 0, z: 0 }, fov: 45 });

function fakeViewer(pool, key, camera = null) {
  const calls = {
    onActivate: vi.fn(),
    onDeactivate: vi.fn(() => camera),
    onBlock: vi.fn(),
  };
  const handle = pool.register(key, calls);
  return { handle, ...calls };
}

/** n viewers, each shown in order, so all of them are active and visible. */
function fillPool(pool, n) {
  return Array.from({ length: n }, (_, i) => {
    const v = fakeViewer(pool, `page-${i}`, cam(i));
    v.handle.show();
    return v;
  });
}

describe("active viewers: limit", () => {
  it("allows 7 active viewers by default", () => {
    expect(ACTIVE_VIEWER_LIMIT).toBe(7);
    const pool = createActiveViewers();
    expect(pool.limit).toBe(7);
    const viewers = fillPool(pool, 7);
    expect(pool.activeCount).toBe(7);
    for (const v of viewers) {
      expect(v.handle.state).toBe("active");
      expect(v.onActivate).toHaveBeenCalledTimes(1);
    }
  });

  it("does not turn a viewer on before its page becomes visible", () => {
    const pool = createActiveViewers();
    const v = fakeViewer(pool, "page");
    expect(v.handle.state).toBe("inactive");
    expect(v.onActivate).not.toHaveBeenCalled();
    expect(pool.activeCount).toBe(0);
  });

  it("turns a viewer on with no camera the first time its page becomes visible", () => {
    const pool = createActiveViewers();
    const v = fakeViewer(pool, "page");
    v.handle.show();
    expect(v.onActivate).toHaveBeenCalledWith(null);
    expect(v.handle.state).toBe("active");
  });

  it("keeps the slot of a viewer that scrolls out and back in while there is room", () => {
    const pool = createActiveViewers();
    const v = fakeViewer(pool, "page");
    v.handle.show();
    v.handle.hide();
    v.handle.show();
    expect(v.onActivate).toHaveBeenCalledTimes(1);
    expect(v.onDeactivate).not.toHaveBeenCalled();
    expect(v.handle.state).toBe("active");
  });

  it("honours a custom limit", () => {
    const pool = createActiveViewers({ limit: 2 });
    fillPool(pool, 2);
    const third = fakeViewer(pool, "third");
    third.handle.show();
    expect(pool.activeCount).toBe(2);
    expect(third.handle.state).toBe("blocked");
  });
});

describe("active viewers: turning off the one off screen the longest", () => {
  it("turns off the active viewer that has been off screen the longest when the 8th needs a slot", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    viewers[4].handle.hide(); // off screen first: the longest
    viewers[1].handle.hide();
    viewers[6].handle.hide();

    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();

    expect(viewers[4].onDeactivate).toHaveBeenCalledTimes(1);
    expect(viewers[4].handle.state).toBe("inactive");
    for (const i of [0, 1, 2, 3, 5, 6]) expect(viewers[i].onDeactivate).not.toHaveBeenCalled();
    expect(eighth.handle.state).toBe("active");
    expect(pool.activeCount).toBe(7);
  });

  it("uses the order in which viewers left the screen, not the order they were created", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    viewers[0].handle.hide();
    viewers[0].handle.show(); // came back: no longer off screen
    viewers[5].handle.hide();
    viewers[0].handle.hide(); // off screen again, more recently than 5

    fakeViewer(pool, "page-8").handle.show();

    expect(viewers[5].onDeactivate).toHaveBeenCalledTimes(1);
    expect(viewers[0].onDeactivate).not.toHaveBeenCalled();
  });

  it("turns a turned-off viewer back on when it becomes visible again", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    viewers[2].handle.hide();
    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();
    eighth.handle.hide(); // now the 8th is the only one off screen

    viewers[2].handle.show();

    expect(viewers[2].handle.state).toBe("active");
    expect(viewers[2].onActivate).toHaveBeenCalledTimes(2);
    expect(eighth.onDeactivate).toHaveBeenCalledTimes(1);
    expect(pool.activeCount).toBe(7);
  });
});

describe("active viewers: refusing when all are visible", () => {
  it("refuses the 8th viewer when all 7 active viewers are visible", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    const eighth = fakeViewer(pool, "page-8");

    eighth.handle.show();

    expect(eighth.handle.state).toBe("blocked");
    expect(eighth.onBlock).toHaveBeenCalledTimes(1);
    expect(eighth.onActivate).not.toHaveBeenCalled();
    for (const v of viewers) expect(v.onDeactivate).not.toHaveBeenCalled();
    expect(pool.activeCount).toBe(7);
  });

  it("gives a waiting viewer the slot freed when an active viewer is released", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();

    viewers[3].handle.release();

    expect(eighth.handle.state).toBe("active");
    expect(eighth.onActivate).toHaveBeenCalledTimes(1);
    expect(pool.activeCount).toBe(7);
  });

  it("gives a waiting viewer the slot of an active viewer that leaves the screen", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();

    viewers[3].handle.hide();

    expect(viewers[3].onDeactivate).toHaveBeenCalledTimes(1);
    expect(viewers[3].handle.state).toBe("inactive");
    expect(eighth.handle.state).toBe("active");
  });

  it("does not activate a waiting viewer that left the screen before a slot was free", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();
    eighth.handle.hide();

    viewers[3].handle.release();

    expect(eighth.onActivate).not.toHaveBeenCalled();
    expect(eighth.handle.state).toBe("inactive");
  });
});

describe('active viewers: "Carregar aqui"', () => {
  it("turns off the oldest active viewer and takes its slot", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7); // page-0 was turned on first: the oldest
    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();

    eighth.handle.loadHere();

    expect(viewers[0].onDeactivate).toHaveBeenCalledTimes(1);
    for (const v of viewers.slice(1)) expect(v.onDeactivate).not.toHaveBeenCalled();
    expect(eighth.handle.state).toBe("active");
    expect(eighth.onActivate).toHaveBeenCalledTimes(1);
    expect(pool.activeCount).toBe(7);
  });

  it("leaves the turned-off visible viewer waiting for a slot", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();

    eighth.handle.loadHere();

    expect(viewers[0].handle.state).toBe("blocked");
    expect(viewers[0].onBlock).toHaveBeenCalledTimes(1);
  });

  it("does nothing for a viewer that is already active", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);

    viewers[6].handle.loadHere();

    expect(viewers[6].onActivate).toHaveBeenCalledTimes(1);
    for (const v of viewers) expect(v.onDeactivate).not.toHaveBeenCalled();
  });
});

describe("active viewers: local camera kept per page", () => {
  it("gives a turned-off viewer back its local camera when it turns on again", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7); // page-i returns cam(i) when turned off
    viewers[2].handle.hide();
    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();
    eighth.handle.hide();

    viewers[2].handle.show();

    expect(viewers[2].onActivate).toHaveBeenLastCalledWith(cam(2));
  });

  it("keeps each page's camera apart", () => {
    const pool = createActiveViewers({ limit: 1 });
    const a = fakeViewer(pool, "page-a", cam(1));
    const b = fakeViewer(pool, "page-b", cam(2));
    a.handle.show();
    a.handle.hide();
    b.handle.show(); // turns a off, saves cam(1) for page-a
    b.handle.hide();
    a.handle.show(); // turns b off, saves cam(2) for page-b
    a.handle.hide();
    b.handle.show();

    expect(a.onActivate).toHaveBeenLastCalledWith(cam(1));
    expect(b.onActivate).toHaveBeenLastCalledWith(cam(2));
  });

  it("gives the saved camera to a new viewer of the same page", () => {
    const pool = createActiveViewers({ limit: 1 });
    const first = fakeViewer(pool, "page-a", cam(5));
    const b = fakeViewer(pool, "page-b");
    first.handle.show();
    first.handle.hide();
    b.handle.show(); // turns page-a off, saves cam(5)
    first.handle.release(); // the journal closed page-a's sheet
    b.handle.release();

    const reopened = fakeViewer(pool, "page-a"); // same page, new sheet, same session
    reopened.handle.show();

    expect(reopened.onActivate).toHaveBeenCalledWith(cam(5));
  });

  it("returns a stored camera only once a viewer of that page is turned on", () => {
    const pool = createActiveViewers({ limit: 1 });
    const a = fakeViewer(pool, "page-a", cam(3));
    const b = fakeViewer(pool, "page-b");
    a.handle.show();
    a.handle.hide();
    b.handle.show(); // a off, cam(3) saved
    b.handle.release(); // slot free again

    a.handle.show();

    expect(a.onActivate).toHaveBeenLastCalledWith(cam(3));
  });
});

describe("active viewers: release", () => {
  it("frees the slot and calls onDeactivate once even if released twice", () => {
    const pool = createActiveViewers();
    const v = fakeViewer(pool, "page");
    v.handle.show();

    v.handle.release();
    v.handle.release();

    expect(v.onDeactivate).toHaveBeenCalledTimes(1);
    expect(v.handle.state).toBe("released");
    expect(pool.activeCount).toBe(0);
  });

  it("never activates a released viewer again", () => {
    const pool = createActiveViewers();
    const v = fakeViewer(pool, "page");
    v.handle.show();
    v.handle.release();

    v.handle.show();
    v.handle.loadHere();

    expect(v.onActivate).toHaveBeenCalledTimes(1);
    expect(v.handle.state).toBe("released");
    expect(pool.activeCount).toBe(0);
  });

  it("does not call onDeactivate when releasing a viewer that was never turned on", () => {
    const pool = createActiveViewers();
    const v = fakeViewer(pool, "page");
    v.handle.release();
    expect(v.onDeactivate).not.toHaveBeenCalled();
    expect(v.handle.state).toBe("released");
  });

  it("never picks a released viewer to turn off", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 7);
    viewers[0].handle.hide();
    viewers[0].handle.release();
    viewers[1].handle.hide();

    fakeViewer(pool, "page-8").handle.show(); // a slot is free: nobody is turned off
    expect(viewers[1].onDeactivate).not.toHaveBeenCalled();
    expect(viewers[0].onDeactivate).toHaveBeenCalledTimes(1);
  });

  it("frees the slot of a page that vanished without a callback (permission change, search filter)", () => {
    const pool = createActiveViewers();
    const viewers = fillPool(pool, 6);
    let connected = true;
    const vanishing = {
      onActivate: vi.fn(),
      onDeactivate: vi.fn(() => null),
      onBlock: vi.fn(),
      isConnected: () => connected,
    };
    const gone = pool.register("page-gone", vanishing);
    gone.show(); // 7 active, all visible
    connected = false; // its element left the DOM; no hide, no close

    const eighth = fakeViewer(pool, "page-8");
    eighth.handle.show();

    expect(eighth.handle.state).toBe("active");
    expect(gone.state).toBe("released");
    expect(vanishing.onDeactivate).toHaveBeenCalledTimes(1);
    for (const v of viewers) expect(v.onDeactivate).not.toHaveBeenCalled();
    expect(pool.activeCount).toBe(7);
  });
});

describe("active viewers: never more WebGL contexts than the limit", () => {
  /** Viewers whose callbacks append to one shared log, to check the order across viewers. */
  function loggedViewer(pool, key, log) {
    const calls = {
      onActivate: vi.fn(() => log.push(`activate:${key}`)),
      onDeactivate: vi.fn(() => {
        log.push(`deactivate:${key}`);
        return null;
      }),
      onBlock: vi.fn(() => log.push(`block:${key}`)),
    };
    return { handle: pool.register(key, calls), ...calls };
  }

  it("turns the chosen viewer off before turning the 8th on", () => {
    const pool = createActiveViewers();
    const log = [];
    const viewers = Array.from({ length: 7 }, (_, i) => loggedViewer(pool, `page-${i}`, log));
    for (const v of viewers) v.handle.show();
    viewers[3].handle.hide();
    log.length = 0;

    loggedViewer(pool, "page-8", log).handle.show();

    expect(log).toEqual(["deactivate:page-3", "activate:page-8"]);
  });

  it('turns the oldest viewer off before "Carregar aqui" turns the 8th on', () => {
    const pool = createActiveViewers();
    const log = [];
    const viewers = Array.from({ length: 7 }, (_, i) => loggedViewer(pool, `page-${i}`, log));
    for (const v of viewers) v.handle.show();
    const eighth = loggedViewer(pool, "page-8", log);
    eighth.handle.show(); // blocked: all 7 visible
    log.length = 0;

    eighth.handle.loadHere();

    expect(log.indexOf("deactivate:page-0")).toBeGreaterThanOrEqual(0);
    expect(log.indexOf("deactivate:page-0")).toBeLessThan(log.indexOf("activate:page-8"));
  });
});
