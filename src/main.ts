import { expectedUnsavedWounds } from "./engine/attack";
import type { Weapon, Target } from "./engine/types";

function readNumber(id: string): number {
  const input = document.querySelector<HTMLInputElement>(`#${id}`)!;
  return Number(input.value); // o campo entrega texto
}

const form = document.querySelector<HTMLFormElement>("#attack-form")!;
const result = document.querySelector<HTMLParagraphElement>("#result")!;

const invulCheckbox = document.querySelector<HTMLInputElement>("#has-invul")!;
const invulRow = document.querySelector<HTMLParagraphElement>("#invul-row")!;

invulCheckbox.addEventListener("change", () => {
  invulRow.hidden = !invulCheckbox.checked;
});

form.addEventListener("submit", (event) => {
  event.preventDefault(); 

  const hasInvul = document.querySelector<HTMLInputElement>("#has-invul")!.checked;

  const weapon: Weapon = {
    attacks: readNumber("attacks"),
    skill: readNumber("skill"),
    strength: readNumber("strength"),
    ap: readNumber("ap"),
    damage: 1
  };

  const target: Target = {
    toughness: readNumber("toughness"),
    save: readNumber("save"),
    invulnerable: hasInvul ? readNumber("invul") : undefined
  };

  const averageWounds = expectedUnsavedWounds(weapon, target);
  result.textContent = `Average: ${averageWounds.toFixed(2)}`;
});