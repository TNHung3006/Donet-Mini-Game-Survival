using System.Numerics;
using Raylib_cs;

namespace MiniSurvivors
{
    public class ExperienceGem
    {
        public Vector2 Position { get; set; }
        public float Radius { get; set; }
        public float Experience { get; set; }
        private float attractSpeed = 0f;
        private const float MAX_ATTRACT_SPEED = 500f;
        private const float ATTRACT_RANGE = 150f;

        public ExperienceGem(Vector2 position, float experience = 10f)
        {
            Position = position;
            Experience = experience;
            Radius = 6f;
        }

        public void Update(Player player, float deltaTime)
        {
            // Kiểm tra khoảng cách đến Player
            float distance = Vector2.Distance(Position, player.Position);

            // Nếu Player ở gần, viên ngọc bay về phía Player
            if (distance < ATTRACT_RANGE)
            {
                Vector2 direction = player.Position - Position;
                if (direction != Vector2.Zero)
                {
                    direction = Vector2.Normalize(direction);
                    attractSpeed = Math.Min(attractSpeed + 800f * deltaTime, MAX_ATTRACT_SPEED);
                    Position += direction * attractSpeed * deltaTime;
                }
            }
            else
            {
                // Reset speed khi ra ngoài range
                attractSpeed = 0f;
            }
        }

        public void Draw()
        {
            // Vẽ ngọc EXP hình tròn màu vàng
            Raylib.DrawCircleV(Position, Radius, Color.Yellow);
            Raylib.DrawCircleLinesV(Position, Radius, new Color(255, 200, 0, 255));
        }

        public bool IsOffScreen()
        {
            return Position.X < -50 || Position.X > 1050 || 
                   Position.Y < -50 || Position.Y > 750;
        }
    }
}
