/** Profile of the attacking weapon */
export interface Weapon {
  attacks: number;   
  skill: number;     
  strength: number;
  ap: number;        
  damage: number;
  sustained?: number;
  lethal?: boolean; 
}

/** Defensive profile of the target */
export interface Target {
  models: number;
  wounds: number;
  woundsRemaining: number; 
  toughness: number;
  save: number;    
  invulnerable?: number;  
  fnp?: number;
}