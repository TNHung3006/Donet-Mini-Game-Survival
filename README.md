# Mini-Survivors - Project Plan

Welcome to the **Mini-Survivors** project, a minimalist roguelike survival game inspired by the hit genre of "Vampire Survivors". This game is designed to be highly accessible, playable with one hand, yet offering deep tactical strategy through random roguelike power-ups.

This project is written in **C#**, targeting a clean Console-based OOP implementation that can easily scale or transition into modern game engines like Unity or Godot later on.

---

## 🎮 Game Overview

### 1. Lore & Theme
The player takes on the role of a lone knight trapped in a monster-infested valley under a full moon. You must move skillfully to dodge endless waves of enemies (spiders, bats, zombies, demons) and survive until dawn.

### 2. Core Gameplay Loop
1. **Movement**: The player controls only the character's movement (using WASD / Arrow keys or an on-screen Joystick for mobile).
2. **Auto-Attack**: The character automatically attacks the closest enemy with equipped weapons on a timer (no manual aiming or clicking required).
3. **Collect Experience**: Defeated enemies drop Experience Gems (EXP Gems). Collect them to fill up your experience bar.
4. **Roguelike Upgrades**: Upon leveling up, the game pauses to present **3 random upgrades** (e.g., Increase Damage, add a new weapon, heal HP, etc.). Select 1 to power up.
5. **Objective**: Survive increasingly challenging enemy waves until the timer runs out (e.g., 5 minutes or defeating the final Boss).

---

## 🛠️ Software Architecture (C# Class Structure)

The project will be organized using a clean Object-Oriented Programming (OOP) model:

1. **`Program.cs` / `GameEngine.cs`**: Manages the game loop (Update, Draw, Input) and game states (Menu, Playing, GameOver).
2. **`Entity.cs` (Base Class)**: Contains common attributes of living entities such as Position (X, Y), Health (HP), and Movement Speed.
3. **`Player.cs` (Inherits Entity)**:
   - Unique properties: Level, current EXP, EXP needed for next level (NextLevelEXP), list of owned weapons.
   - Methods: `Move()`, `TakeDamage()`, `GainEXP()`, `LevelUp()`.
4. **`Enemy.cs` (Inherits Entity)**:
   - Different enemy types (Bat - fast but low health, Zombie - slow but tanky, Boss - extremely strong).
   - Methods: `MoveTowardsPlayer()`, `OnDeath()`.
5. **`Weapon.cs` (Base Class for Weapons)**:
   - Attributes: Damage, Attack Cooldown, Range.
   - Weapon types:
     - *Light Sword*: Slashes the nearest enemy.
     - *Lightning Bolt*: Strikes random enemies on the screen.
     - *Shielding Orbs*: Orbs spinning around the player dealing continuous damage.
6. **`Projectile.cs`**: Represents projectiles or movement effects of weapons.
7. **`PowerUpManager.cs`**: Manages the random skill generation system on level-up.

---

## 📅 Development Roadmap (Phases)

Development is split into **4 phases**:

### Phase 1: Core Logic Foundation
- [ ] Initialize C# Console project with OOP structure.
- [ ] Set up a basic 2D board/map coordinate system.
- [ ] Create a movable Player character and a basic Enemy type that pathfinds toward the Player.
- [ ] Implement the basic Game Loop.

### Phase 2: Combat Mechanics & EXP System
- [ ] Implement automatic player attacks.
- [ ] Add collision detection and damage calculation (Player takes damage on contact, enemies take damage from projectiles/attacks).
- [ ] Add EXP Gem drops on enemy death and character leveling mechanics upon collection.

### Phase 3: Roguelike Upgrades (Addictive Loop)
- [ ] Implement game pausing on level-up.
- [ ] Build a pool of 5-8 unique upgrade skills.
- [ ] Write a random-picker algorithm to display 3 unique upgrade options.
- [ ] Apply upgraded attributes to the player/weapons.

### Phase 4: Enemy Waves & Polish
- [ ] Design time-based enemy spawning waves (more enemies and stronger variants over time).
- [ ] Add a final Boss spawning at the final minute.
- [ ] Polish the Win/Loss screens and scoreboards.
- [ ] Ready the engine for graphical upgrading (Unity/Godot) if desired.

---

*Enjoy building your first highly-addictive game!* 🚀
