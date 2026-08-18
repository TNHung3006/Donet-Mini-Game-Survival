using System.Numerics;

namespace MiniSurvivors
{
    public class PowerUp
    {
        public string Name { get; set; }
        public string Description { get; set; }
        public Action<Player> ApplyEffect { get; set; }

        public PowerUp(string name, string description, Action<Player> applyEffect)
        {
            Name = name;
            Description = description;
            ApplyEffect = applyEffect;
        }
    }
}
