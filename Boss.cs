using System.Numerics;
using Raylib_cs;

namespace MiniSurvivors
{
    public class Boss : Enemy
    {
        public Boss(float x, float y) : base(x, y)
        {
            // Boss stats
            Radius = 30f;
            MaxHp = 200f;
            CurrentHp = 200f;
            Speed = 100f; // Chậm hơn enemy thường
        }

        public override void Draw()
        {
            // Vẽ Boss hình tròn màu đỏ tím (magenta)
            Raylib.DrawCircleV(Position, Radius, new Color(255, 0, 255, 255));
            Raylib.DrawCircleLinesV(Position, Radius, Color.White);

            // Vẽ halo xung quanh Boss
            Raylib.DrawCircleLinesV(Position, Radius + 10, new Color(255, 100, 255, 100));
        }
    }
}
