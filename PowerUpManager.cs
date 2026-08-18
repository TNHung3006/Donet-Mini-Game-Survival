namespace MiniSurvivors
{
    public class PowerUpManager
    {
        private List<PowerUp> allPowerUps = new List<PowerUp>();
        private Random random = new Random();

        public PowerUpManager()
        {
            InitializePowerUps();
        }

        private void InitializePowerUps()
        {
            allPowerUps.Add(new PowerUp(
                "Speed Up",
                "+50 Movement Speed",
                (player) => player.Speed += 50f
            ));

            allPowerUps.Add(new PowerUp(
                "Damage +",
                "+10 Projectile Damage",
                (player) => player.ProjectileDamage += 10f
            ));

            allPowerUps.Add(new PowerUp(
                "Fire Rate +",
                "Cooldown -0.1s",
                (player) => player.AttackCooldown = Math.Max(0.2f, player.AttackCooldown - 0.1f)
            ));

            allPowerUps.Add(new PowerUp(
                "Heal",
                "+30 HP",
                (player) => player.CurrentHp = Math.Min(player.CurrentHp + 30f, player.MaxHp)
            ));

            allPowerUps.Add(new PowerUp(
                "Max HP +",
                "+25 Max HP, Full Heal",
                (player) =>
                {
                    player.MaxHp += 25f;
                    player.CurrentHp = player.MaxHp;
                }
            ));

            allPowerUps.Add(new PowerUp(
                "Size Up",
                "+3 Radius",
                (player) => player.Radius += 3f
            ));

            allPowerUps.Add(new PowerUp(
                "Flame Sword",
                "+25 Damage",
                (player) => player.ProjectileDamage += 25f
            ));

            allPowerUps.Add(new PowerUp(
                "Armor",
                "-30% Damage Taken",
                (player) => player.DamageReduction = 0.3f
            ));
        }

        public List<PowerUp> GetRandomPowerUps(int count = 3)
        {
            List<PowerUp> selected = new List<PowerUp>();
            List<PowerUp> available = new List<PowerUp>(allPowerUps);

            for (int i = 0; i < count && available.Count > 0; i++)
            {
                int index = random.Next(available.Count);
                selected.Add(available[index]);
                available.RemoveAt(index);
            }

            return selected;
        }
    }
}
