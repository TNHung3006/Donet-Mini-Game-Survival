using System.Numerics;
using Raylib_cs;

namespace MiniSurvivors
{
    public class Player : Entity
    {
        public int Level { get; set; }
        public float CurrentEXP { get; set; }
        public float NextLevelEXP { get; set; }
        public float ProjectileDamage { get; set; }
        public float AttackCooldown { get; set; }
        public float DamageReduction { get; set; }

        public Player(float x, float y) : base(x, y, radius: 20f, hp: 100f, speed: 250f)
        {
            Level = 1;
            CurrentEXP = 0f;
            NextLevelEXP = 100f;
            ProjectileDamage = 20f;
            AttackCooldown = 0.8f;
            DamageReduction = 0f;
        }

        public override void Update(float deltaTime)
        {
            Update(deltaTime, null);
        }

        public void Update(float deltaTime, Map? map)
        {
            Vector2 moveDir = Vector2.Zero;

            if (Raylib.IsKeyDown(KeyboardKey.W) || Raylib.IsKeyDown(KeyboardKey.Up)) moveDir.Y -= 1;
            if (Raylib.IsKeyDown(KeyboardKey.S) || Raylib.IsKeyDown(KeyboardKey.Down)) moveDir.Y += 1;
            if (Raylib.IsKeyDown(KeyboardKey.A) || Raylib.IsKeyDown(KeyboardKey.Left)) moveDir.X -= 1;
            if (Raylib.IsKeyDown(KeyboardKey.D) || Raylib.IsKeyDown(KeyboardKey.Right)) moveDir.X += 1;

            if (moveDir != Vector2.Zero)
            {
                moveDir = Vector2.Normalize(moveDir);

                if (map == null)
                {
                    Position += moveDir * Speed * deltaTime;
                }
                else
                {
                    Vector2 attemptedX = Position + new Vector2(moveDir.X * Speed * deltaTime, 0);
                    if (!map.IsBlocked(attemptedX, Radius))
                    {
                        Position = attemptedX;
                    }

                    Vector2 attemptedY = Position + new Vector2(0, moveDir.Y * Speed * deltaTime);
                    if (!map.IsBlocked(attemptedY, Radius))
                    {
                        Position = attemptedY;
                    }
                }
            }

            // Giữ cho Player không đi ra khỏi màn hình (1000x700)
            float clampedX = Math.Clamp(Position.X, Radius, 1000 - Radius);
            float clampedY = Math.Clamp(Position.Y, Radius, 700 - Radius);
            Position = new Vector2(clampedX, clampedY);
        }

        public override void Draw()
        {
            // Vẽ nhân vật hình tròn màu xanh dương
            Raylib.DrawCircleV(Position, Radius, Color.Blue);
            // Vẽ viền ngoài cho nổi bật
            Raylib.DrawCircleLinesV(Position, Radius, new Color(0, 0, 139, 255));
        }

        public void GainEXP(float amount)
        {
            CurrentEXP += amount;
        }

        public bool CheckLevelUp()
        {
            if (CurrentEXP >= NextLevelEXP)
            {
                LevelUp();
                return true;
            }
            return false;
        }

        private void LevelUp()
        {
            CurrentEXP -= NextLevelEXP;
            Level++;
            NextLevelEXP = Level * 100f; // Mỗi level cần 100 * level EXP để level up
        }
    }
}
