import { parseShowPayload, SHOW_MODEL_QUERY, summarizeShowResults } from "../core/show-model.js";
import { MODULE_ID } from "./constants.js";

/** Content of the "Mostrar aos jogadores" dialog. */
const DIALOG_TEMPLATE = `modules/${MODULE_ID}/templates/show-dialog.hbs`;

/** How long the GM waits for each player's answer before counting it as failed. */
const QUERY_TIMEOUT_MS = 10_000;

/**
 * Receiver of the showModel query (registered in `CONFIG.queries` on `init`). Core calls it as
 * `handler(data, { user, timeout })`, where `user` is the sender. Every user has QUERY_USER by default,
 * so only GMs (and Assistants) are obeyed.
 *
 * A refusal throws: core turns it into a rejected result for that user, so the GM's `User.queryMany`
 * counts it as failed with the reason, and nothing is opened here.
 * @param {(snapshot: import("../core/show-model.js").ShowPayload) => Promise<unknown>} openSnapshot
 *   Opens (or updates and brings to front) the model window for this snapshot.
 * @returns {(data: unknown, context?: { user?: any }) => Promise<{ ok: true }>}
 */
export function createShowModelHandler(openSnapshot) {
  return async (data, { user } = {}) => {
    if (!user?.isGM) throw new Error(`${MODULE_ID} | showModel refused: the sender is not a GM`);
    const snapshot = parseShowPayload(data);
    if (!snapshot) throw new Error(`${MODULE_ID} | showModel refused: invalid payload`);
    await openSnapshot(snapshot);
    return { ok: true };
  };
}

/**
 * "Mostrar aos jogadores": asks the GM which connected players get the model, sends them the payload
 * and reports how many received it. Never writes a document and never sends camera data (golden
 * rule 1): the payload is built by `buildShowPayload` from the page's data.
 * @param {import("../core/show-model.js").ShowPayload} payload
 */
export async function showToPlayers(payload) {
  try {
    await sendToChosenPlayers(payload);
  } catch (error) {
    // Called from click actions without await: never leave a rejection unhandled; tell the GM.
    console.error(`${MODULE_ID} | Could not show the model to players`, error);
    ui.notifications.error(game.i18n.localize("JOURNAL3D.Show.Error"));
  }
}

/** @param {import("../core/show-model.js").ShowPayload} payload */
async function sendToChosenPlayers(payload) {
  if (!game.user.isGM || !payload?.src) return;
  const connected = () => game.users.filter((/** @type {any} */ u) => u.active && !u.isGM);
  const players = connected();
  if (!players.length) {
    ui.notifications.warn(game.i18n.localize("JOURNAL3D.Show.NoPlayers"));
    return;
  }
  const chosen = await choosePlayers(players);
  if (!chosen) return;
  // Players may have left while the dialog was open: send only to who is still connected.
  const all = chosen === "all";
  const recipients = connected().filter((/** @type {any} */ u) => all || chosen.includes(u.id));
  if (!recipients.length) {
    ui.notifications.warn(game.i18n.localize("JOURNAL3D.Show.NoPlayers"));
    return;
  }
  const results = await foundry.documents.User.queryMany(recipients, SHOW_MODEL_QUERY, payload, {
    timeout: QUERY_TIMEOUT_MS,
  });
  /** @type {{ userId: string, ok: boolean }[]} */
  const outcomes = [];
  for (const [user, result] of results) {
    const ok = result.status === "fulfilled" && result.value?.ok === true;
    if (!ok) {
      const reason = result.status === "rejected" ? result.reason : result.value;
      console.warn(`${MODULE_ID} | ${user.name} did not receive the model`, reason);
    }
    outcomes.push({ userId: user.id, ok });
  }
  const summary = summarizeShowResults(outcomes);
  if (summary.shown) {
    ui.notifications.info(game.i18n.format("JOURNAL3D.Show.Shown", { count: String(summary.shown) }));
  }
  if (summary.failed) {
    ui.notifications.warn(game.i18n.format("JOURNAL3D.Show.Failed", { count: String(summary.failed) }));
  }
}

/**
 * The DialogV2 with "All connected players" and one box per connected player.
 * @param {any[]} players Connected non-GM users.
 * @returns {Promise<"all" | string[] | null>} "all", the chosen user ids, or null when cancelled or
 *   nobody was chosen.
 */
async function choosePlayers(players) {
  const content = await foundry.applications.handlebars.renderTemplate(DIALOG_TEMPLATE, {
    users: players.map((u) => ({ id: u.id, name: u.name })),
  });
  const result = await foundry.applications.api.DialogV2.prompt({
    window: { title: "JOURNAL3D.Show.Title", icon: "fa-solid fa-eye" },
    classes: [`${MODULE_ID}-show-dialog`],
    content,
    ok: {
      label: "JOURNAL3D.Show.Confirm",
      icon: "fa-solid fa-eye",
      callback: (/** @type {Event} */ _event, /** @type {HTMLButtonElement} */ button) =>
        readChoice(/** @type {HTMLFormElement} */ (button.form)),
    },
    // Same behaviour as the core "Show to players" dialog: "All" checks and locks every player box.
    render: (/** @type {Event} */ _event, /** @type {any} */ dialog) => {
      const form = dialog.element?.querySelector("form");
      const all = form?.querySelector('[name="allPlayers"]');
      all?.addEventListener("change", () => {
        for (const box of form.querySelectorAll('[name="players"]')) {
          Object.assign(box, { checked: all.checked, disabled: all.checked });
        }
      });
    },
  });
  if (result === "all") return result;
  if (Array.isArray(result) && result.length) return result;
  if (Array.isArray(result)) ui.notifications.warn(game.i18n.localize("JOURNAL3D.Show.NoneChosen"));
  return null;
}

/**
 * @param {HTMLFormElement | null} form
 * @returns {"all" | string[]}
 */
function readChoice(form) {
  if (!form) return [];
  const all = /** @type {HTMLInputElement | null} */ (form.querySelector('[name="allPlayers"]'));
  if (all?.checked) return "all";
  return [...form.querySelectorAll('[name="players"]')]
    .filter((box) => /** @type {HTMLInputElement} */ (box).checked)
    .map((box) => /** @type {HTMLInputElement} */ (box).value);
}
