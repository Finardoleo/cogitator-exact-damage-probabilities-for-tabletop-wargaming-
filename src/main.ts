import { expectedUnsavedWounds, expectedDamage, killProbability } from "./engine/attack";
import type { Weapon, Target } from "./engine/types";

function getInput(id: string): HTMLInputElement {
  return document.querySelector<HTMLInputElement>(`#${id}`)!;
}

function readNumber(id: string): number {
  return Number(getField(id).value);
}

function getField(id: string): HTMLInputElement | HTMLSelectElement {
  return document.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
}


function bindOptionalField(checkbox: HTMLInputElement, inputId: string, rowId: string): void {
const input = getField(inputId);
const row = document.querySelector<HTMLParagraphElement>(`#${rowId}`)!;

const update = () => {
    row.hidden = !checkbox.checked;
    input.disabled = !checkbox.checked;
};

  checkbox.addEventListener("change", update);
  update(); 
}

const form = document.querySelector<HTMLFormElement>("#attack-form")!;
const result = document.querySelector<HTMLParagraphElement>("#result")!;
const invulCheckbox = getInput("has-invul");
const fnpCheckbox = getInput("has-fnp");
const lethalCheckbox = getInput("has-lethal");
const sustainedCheckbox = getInput("has-sustained");
const coverCheckbox = getInput("has-cover");

bindOptionalField(invulCheckbox, "invul", "invul-row");
bindOptionalField(fnpCheckbox, "fnp", "fnp-row");
bindOptionalField(sustainedCheckbox, "sustained", "sustained-row");

const woundsInput = getInput("wounds");
const remainingInput = getInput("wounds-remaining");

woundsInput.addEventListener("input", () => {
  remainingInput.max = woundsInput.value;
  remainingInput.value = woundsInput.value; // começa com o modelo ileso
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const weapon: Weapon = {
    attacks: readNumber("attacks"),
    skill: readNumber("skill") + (coverCheckbox.checked ? 1 : 0),
    strength: readNumber("strength"),
    ap: -readNumber("ap"),
    damage: readNumber("damage"),
    lethal: lethalCheckbox.checked,
    sustained: sustainedCheckbox.checked ? readNumber("sustained") : undefined,
  };

  const target: Target = {
    toughness: readNumber("toughness"),
    save: readNumber("save"),
    invulnerable: invulCheckbox.checked ? readNumber("invul") : undefined,
    fnp: fnpCheckbox.checked ? readNumber("fnp") : undefined,
    models: readNumber("models"),
    wounds: readNumber("wounds"),
    woundsRemaining: readNumber("wounds-remaining")
  };

  const averageAttacks = expectedUnsavedWounds(weapon, target);
  const averageDamage = expectedDamage(weapon, target);
  const chanceToKill = killProbability(weapon, target);
  result.textContent = `Attacks: ${averageAttacks.toFixed(2)} | Damage: ${averageDamage.toFixed(2)} | Chance to kill: ${chanceToKill.toFixed(2)}`;
});