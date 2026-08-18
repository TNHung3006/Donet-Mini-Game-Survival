using System.Numerics;
using Raylib_cs;

namespace MiniSurvivors
{
    public class Enemy : Entity
    {
        public Enemy(float x, float y) : base(x, y, radius: 15f, hp: 30f, speed: 150f)
        {
        }

        public void MoveTowardsPlayer(Player player, float deltaTime)
        {
            MoveTowardsPlayer(player, deltaTime, null);
        }

        public void MoveTowardsPlayer(Player player, float deltaTime, Map? map)
        {
            Vector2 direction = player.Position - Position;

            if (direction != Vector2.Zero)
            {
                direction = Vector2.Normalize(direction);
                Vector2 previousPosition = Position;

                Vector2 nextPosition = Position + direction * Speed * deltaTime;

                if (map == null || !map.IsBlocked(nextPosition, Radius))
                {
                    Position = nextPosition;
                    return;
                }

                // Nếu bị vật cản chặn, thử các hướng lệch để quái có thể đi vòng quanh
                Vector2[] alternatives =
                {
                    new Vector2(direction.X, 0f),
                    new Vector2(0f, direction.Y),
                    new Vector2(direction.Y, direction.X),
                    new Vector2(-direction.Y, direction.X),
                    new Vector2(-direction.X, 0f),
                    new Vector2(0f, -direction.Y),
                    new Vector2(-direction.Y, -direction.X),
                    new Vector2(direction.Y, -direction.X)
                };

                foreach (var alt in alternatives)
                {
                    if (alt == Vector2.Zero) continue;

                    Vector2 normalizedAlt = Vector2.Normalize(alt);
                    Vector2 candidate = Position + normalizedAlt * Speed * deltaTime * 0.8f;

                    if (!map.IsBlocked(candidate, Radius))
                    {
                        Position = candidate;
                        return;
                    }
                }

                Position = previousPosition;
            }
        }

        public override void Draw()
        {
            // Vẽ quái vật hình tròn màu đỏ
            Raylib.DrawCircleV(Position, Radius, Color.Red);
            // Vẽ viền ngoài
            Raylib.DrawCircleLinesV(Position, Radius, new Color(180, 0, 0, 255));
        }

        public bool IsAlive => CurrentHp > 0;

        public void TakeDamage(float damage)
        {
            CurrentHp -= damage;
        }
    }
}
