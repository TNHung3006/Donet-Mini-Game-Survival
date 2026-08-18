using System.Numerics;
using Raylib_cs;

namespace MiniSurvivors
{
    public class Projectile
    {
        public Vector2 Position { get; set; }
        public Vector2 Direction { get; set; }
        public float Radius { get; set; }
        public float Speed { get; set; }
        public float Damage { get; set; }

        public Projectile(Vector2 position, Vector2 direction, float damage = 20f)
        {
            Position = position;
            Direction = Vector2.Normalize(direction);
            Radius = 8f;
            Speed = 400f;
            Damage = damage;
        }

        public void Update(float deltaTime)
        {
            Position += Direction * Speed * deltaTime;
        }

        public void Draw()
        {
            // Vẽ đạn hình tròn màu vàng
            Raylib.DrawCircleV(Position, Radius, Color.Yellow);
            Raylib.DrawCircleLinesV(Position, Radius, Color.White);
        }

        public bool IsOffScreen()
        {
            // Kiểm tra nếu đạn ra khỏi màn hình
            return Position.X < -50 || Position.X > 1050 || 
                   Position.Y < -50 || Position.Y > 750;
        }
    }
}
