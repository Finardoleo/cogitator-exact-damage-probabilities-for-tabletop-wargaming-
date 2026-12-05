/** Profile of the attacking weapon */
export interface Weapon {
  attacks: number;   
  skill: number;     
  strength: number;
  ap: number;        
}

/** Defensive profile of the target */
export interface Target {
  toughness: number;
  save: number;      
}