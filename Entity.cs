using System.Numerics;
using Raylib_cs;

namespace MiniSurvivors
{
    public class Entity
    {
        public Vector2 Position { get; set; }
        public float Speed { get; set; }
        public float Radius { get; set; }
        public float MaxHp { get; set; }
        public float CurrentHp { get; set; }

        public Entity(float x, float y, float radius, float hp, float speed)
        {
            Position = new Vector2(x, y);
            Radius = radius;
            MaxHp = hp;
            CurrentHp = hp;
            Speed = speed;
        }

        public virtual void Update(float deltaTime) { }
        public virtual void Draw() { }
    }
}
